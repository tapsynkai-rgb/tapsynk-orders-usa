import "server-only";
import { publicProfileOrigin, TAPSYNK_PROFILE_TABLE } from "@/lib/env";
import { loadListRows } from "@/lib/list-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { palettes, parseDesign, printBucket, submissionFields, type PrintSubmission } from "@/lib/print-design";
import type { Order, OrderCard, Status } from "./orders";

export type SavedFulfillment = {
  id: string;
  fulfillment_status: Status | "processing";
  card_printed?: boolean;
  nfc_encoded?: boolean;
  shipped_at?: string | null;
  tracking_number?: string;
  shipping_carrier?: string;
  fulfillment_notes?: string;
  fulfillment_version?: number;
};

type ShippingAddress = Partial<Record<"line1" | "line2" | "city" | "state" | "postal_code" | "country" | "email" | "phone", string | null>>;

type DbOrder = SavedFulfillment & {
  user_id: string; company_id: string | null; receipt_number: string; created_at: string;
  tier: "virtual" | "ai"; quantity: number; amount_total: number; currency: string;
  shipping_name: string | null; shipping_address: ShippingAddress | null;
};

type CardRow = {
  id: string; user_id: string; company_id: string | null; slug: string;
  full_name: string; company: string; job_title: string; accent: string;
  logo_url: string; email: string; published: boolean;
};
type Buyer = { id: string; full_name: string | null; email: string | null };
type Team = { id: string; name: string };
type Note = { order_id: string; notes: string };

export function fulfillmentFromRow(row: SavedFulfillment) {
  const status = row.fulfillment_status === "processing" ? "new" : row.fulfillment_status;
  const finished = status === "encoded" || status === "shipped" || status === "delivered";
  return {
    id: row.id, status, cardPrinted: row.card_printed ?? finished, nfcEncoded: row.nfc_encoded ?? finished,
    shippedAt: row.shipped_at ?? null, trackingNumber: row.tracking_number ?? "",
    carrier: row.shipping_carrier ?? "", notes: row.fulfillment_notes ?? "",
    version: row.fulfillment_version ?? 0,
  };
}

async function inBatches<T>(ids: string[], read: (ids: string[]) => Promise<T[]>) {
  const rows: T[] = [];
  for (let index = 0; index < ids.length; index += 75) rows.push(...await read(ids.slice(index, index + 75)));
  return rows;
}

function toCard(card: CardRow, profileOrigin: string): OrderCard {
  return {
    id: card.id, name: card.full_name, role: card.job_title, company: card.company,
    profileSlug: card.slug, profileUrl: profileOrigin + "/c/" + encodeURIComponent(card.slug), published: card.published,
    cardDesign: {
      template: "stripe", backgroundColor: "#141629", textColor: "#FFFFFF",
      accentColor: /^#[\da-f]{6}$/i.test(card.accent) ? card.accent : "#2563EB",
      finish: "", logoUrl: card.logo_url || null, showQrOnBack: true,
    },
  };
}

export async function loadOrders() {
  const profileOrigin = publicProfileOrigin();
  const db = createAdminClient();
  const [{ error: versionError }, { error: notesError }, rows] = await Promise.all([
    db.from("orders").select("fulfillment_version").limit(0),
    db.from("order_fulfillment_notes").select("order_id").limit(0),
    loadListRows<DbOrder>((from, to) => db.from("orders").select("*")
      .order("created_at", { ascending: false }).order("id").range(from, to)),
  ]);
  const canSave = !versionError && !notesError;
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const personalIds = [...new Set(rows.filter((row) => !row.company_id).map((row) => row.user_id))];
  const companyIds = [...new Set(rows.flatMap((row) => row.company_id ? [row.company_id] : []))];
  const cardFields = "id,user_id,company_id,slug,full_name,company,job_title,accent,logo_url,email,published";
  const [buyers, personal, employee, teams, notes, submissions] = await Promise.all([
    inBatches<Buyer>(userIds, (ids) => loadListRows((from, to) =>
      db.from(TAPSYNK_PROFILE_TABLE).select("id,full_name,email").in("id", ids).order("id").range(from, to))).catch(() => []),
    inBatches<CardRow>(personalIds, (ids) => loadListRows((from, to) =>
      db.from("cards").select(cardFields).in("user_id", ids).is("company_id", null).order("id").range(from, to))),
    inBatches<CardRow>(companyIds, (ids) => loadListRows((from, to) =>
      db.from("cards").select(cardFields).in("company_id", ids).order("full_name").order("id").range(from, to))),
    inBatches<Team>(companyIds, (ids) => loadListRows((from, to) =>
      db.from("companies").select("id,name").in("id", ids).order("id").range(from, to))),
    !canSave ? Promise.resolve([]) : inBatches<Note>(rows.map((row) => row.id), (ids) => loadListRows((from, to) =>
      db.from("order_fulfillment_notes").select("order_id,notes").in("order_id", ids).order("order_id").range(from, to))),
    inBatches<PrintSubmission>(rows.filter((row) => !row.company_id).map((row) => row.id), (ids) =>
      loadListRows(async (from, to) => {
        const result = await db.from("order_print_submissions").select(submissionFields).in("order_id", ids)
          .order("order_id").range(from, to);
        return ["PGRST205", "42P01"].includes(result.error?.code ?? "") ? { data: [], error: null } : result;
      })),
  ]);
  const assetPaths = [...new Set(submissions.flatMap((row) => [row.photo_path, row.logo_path]
    .filter((path): path is string => Boolean(path))))];
  const signed = await inBatches(assetPaths, async (paths) => {
    const { data } = await db.storage.from(printBucket).createSignedUrls(paths, 3600);
    return data ?? [];
  });
  const assetUrls = new Map(signed.map((asset) => [asset.path, asset.signedUrl]));
  const submissionByOrder = new Map(submissions.map((row) => [row.order_id, row]));
  const noteByOrder = new Map(notes.map((note) => [note.order_id, note.notes]));
  const buyerById = new Map(buyers.map((buyer) => [buyer.id, buyer]));
  const personalById = new Map(personal.map((card) => [card.user_id, card]));
  const teamById = new Map(teams.map((team) => [team.id, team.name]));
  const cardsByTeam = new Map<string, OrderCard[]>();
  for (const card of employee) {
    if (!card.company_id) continue;
    const list = cardsByTeam.get(card.company_id) ?? [];
    list.push(toCard(card, profileOrigin));
    cardsByTeam.set(card.company_id, list);
  }

  const orders: Order[] = rows.map((row) => {
    const buyer = buyerById.get(row.user_id);
    const personalCard = personalById.get(row.user_id);
    const shipping = row.shipping_address;
    const submitted = submissionByOrder.get(row.id);
    const design = submitted ? parseDesign(submitted.design) : null;
    const printDesignUnavailable = Boolean(submitted && !design);
    // Keep the order visible and withhold the default artwork when an actual submission cannot be read.
    let printCard = personalCard && !printDesignUnavailable ? toCard(personalCard, profileOrigin) : null;
    if (design && submitted) {
      const [, backgroundColor, textColor, accentColor] = palettes[design.palette];
      printCard = {
        id: printCard?.id ?? row.id, profileSlug: printCard?.profileSlug ?? "printed-card",
        profileUrl: printCard?.profileUrl ?? "", published: printCard?.published ?? false,
        name: design.name, role: design.role, company: design.company,
        submittedPrint: {
          design,
          photo: submitted.photo_path ? { url: assetUrls.get(submitted.photo_path) ?? null } : null,
          logo: submitted.logo_path ? { url: assetUrls.get(submitted.logo_path) ?? null } : null,
        },
        cardDesign: {
          template: "classic", backgroundColor, textColor, accentColor,
          finish: "", logoUrl: null, showQrOnBack: Boolean(printCard?.profileUrl),
        },
      };
    }
    return {
      ...fulfillmentFromRow({ ...row, fulfillment_notes: noteByOrder.get(row.id) }),
      orderNumber: row.receipt_number, createdAt: row.created_at,
      customerName: row.shipping_name || buyer?.full_name || personalCard?.full_name || "Recipient unavailable",
      email: shipping?.email || buyer?.email || personalCard?.email || "",
      phone: shipping?.phone || "",
      company: row.company_id ? teamById.get(row.company_id) ?? "" : printCard?.company ?? "",
      role: printCard?.role ?? "",
      planType: row.company_id ? "team" : row.tier, quantity: row.quantity,
      amountPaid: row.amount_total, currency: row.currency.toUpperCase(),
      printDesignUnavailable,
      cards: row.company_id ? cardsByTeam.get(row.company_id) ?? [] : printCard ? [printCard] : [],
      shippingAddress: {
        line1: shipping?.line1 ?? "", line2: shipping?.line2 ?? "", city: shipping?.city ?? "",
        state: shipping?.state ?? "", postalCode: shipping?.postal_code ?? "", country: shipping?.country ?? "",
      },
    };
  });
  return { orders, canSave };
}
