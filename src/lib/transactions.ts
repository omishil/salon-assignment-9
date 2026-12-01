import { MongoClient, ObjectId } from "mongodb";

export type Transaction = {
  id: string;
  sessionId: string;
  paymentIntentId: string | null;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceName: string | null;
  serviceCategory: string | null;
  appointmentDate: string | null;
  startTime: string | null;
  endTime: string | null;
  amountTotal: number | null;
  currency: string | null;
  paymentStatus: "Paid" | "Unpaid";
  stripeStatus: string | null;
  createdAt: string | null;
};

export type TransactionsResult = {
  transactions: Transaction[];
  unavailable: boolean;
};

const globalForMongo = globalThis as typeof globalThis & {
  transactionsMongoClient?: MongoClient;
};

function getDatabase() {
  const uri = process.env.BETTER_AUTH_DB;

  if (!uri) {
    throw new Error("BETTER_AUTH_DB is not configured");
  }

  if (!globalForMongo.transactionsMongoClient) {
    globalForMongo.transactionsMongoClient = new MongoClient(uri);
  }

  return globalForMongo.transactionsMongoClient.db(
    process.env.MONGODB_DB ?? "salonbook",
  );
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asIsoString(value: unknown): string | null {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(String(value));

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function asObjectId(value: unknown): ObjectId | null {
  if (value instanceof ObjectId) return value;

  if (typeof value === "string" && ObjectId.isValid(value)) {
    return new ObjectId(value);
  }

  return null;
}

function normalizePaymentStatus(value: unknown): "Paid" | "Unpaid" {
  const status = asString(value).toLowerCase();

  return status === "paid" || status === "no_payment_required"
    ? "Paid"
    : "Unpaid";
}

/**
 * Reads payment records directly from the database on the server.
 * Admin pages only render this data and never write to it.
 */
export async function getAdminTransactions(): Promise<TransactionsResult> {
  try {
    const database = getDatabase();

    const transactionDocs = await database
      .collection("transactions")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const appointmentIds = Array.from(
      new Set(
        transactionDocs
          .map((payment) => asObjectId(payment.appointmentId))
          .filter((value): value is ObjectId => value !== null)
          .map((value) => value.toString()),
      ),
    ).map((value) => new ObjectId(value));

    const appointments = appointmentIds.length
      ? await database
          .collection("appointments")
          .find({ _id: { $in: appointmentIds } })
          .toArray()
      : [];

    const appointmentsById = new Map(
      appointments.map((appointment) => [
        appointment._id.toString(),
        appointment,
      ]),
    );

    const transactions: Transaction[] = transactionDocs.map((payment) => {
      const appointmentId = asObjectId(payment.appointmentId);
      const appointment = appointmentId
        ? appointmentsById.get(appointmentId.toString())
        : undefined;

      const appointmentDate =
        asString(appointment?.appointmentDate) ||
        asString(payment.appointmentDate);

      return {
        id: payment._id.toString(),
        sessionId: asString(payment.sessionId),
        paymentIntentId: asString(payment.paymentIntentId) || null,
        userId: asString(payment.userId),
        customerName:
          asString(payment.userName) ||
          asString(payment.customerName) ||
          asString(appointment?.userName) ||
          "Unknown customer",
        customerEmail:
          asString(payment.userEmail) ||
          asString(payment.customerEmail) ||
          asString(appointment?.userEmail),
        customerPhone:
          asString(payment.userPhone) ||
          asString(payment.customerPhone) ||
          asString(payment.phone),
        serviceName: asString(appointment?.serviceName) || null,
        serviceCategory: asString(appointment?.category) || null,
        appointmentDate: appointmentDate || null,
        startTime: asString(appointment?.startTime) || null,
        endTime: asString(appointment?.endTime) || null,
        amountTotal:
          typeof payment.amountTotal === "number" ? payment.amountTotal : null,
        currency: asString(payment.currency) || null,
        paymentStatus: normalizePaymentStatus(payment.paymentStatus),
        stripeStatus: asString(payment.status) || null,
        createdAt:
          asIsoString(payment.createdAt) || asIsoString(payment.updatedAt),
      };
    });

    return { transactions, unavailable: false };
  } catch {
    return { transactions: [], unavailable: true };
  }
}
