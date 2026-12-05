import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { MongoClient } from "mongodb";

const dbName = process.env.MONGODB_DB ?? "salonbook";
const uri = process.env.BETTER_AUTH_DB ?? (() => {
  throw new Error("BETTER_AUTH_DB is missing");
})();

type MongoGlobal = typeof globalThis & {
  mongoClient?: MongoClient;
  mongoClientPromise?: Promise<MongoClient>;
  betterAuthInstance?: ReturnType<typeof createAuth>;
};

const globalForMongo = globalThis as MongoGlobal;

function createClient() {
  return new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
}

export function getMongoClient() {
  if (!globalForMongo.mongoClient) {
    globalForMongo.mongoClient = createClient();
    globalForMongo.mongoClientPromise = undefined;
  }
  return globalForMongo.mongoClient;
}

export async function connectMongo() {
  let client = getMongoClient();

  if (globalForMongo.mongoClientPromise) {
    try {
      await globalForMongo.mongoClientPromise;
      // Detect a closed/stale topology so warm serverless instances recover.
      await client.db(dbName).command({ ping: 1 });
      return client;
    } catch {
      globalForMongo.mongoClientPromise = undefined;
      globalForMongo.mongoClient = undefined;
      globalForMongo.betterAuthInstance = undefined;
      try {
        await client.close();
      } catch {
        // ignore close errors on stale clients
      }
      client = getMongoClient();
    }
  }

  globalForMongo.mongoClientPromise = client.connect().catch(async (err) => {
    globalForMongo.mongoClientPromise = undefined;
    globalForMongo.mongoClient = undefined;
    globalForMongo.betterAuthInstance = undefined;
    try {
      await client.close();
    } catch {
      // ignore
    }
    throw err;
  });

  await globalForMongo.mongoClientPromise;
  return client;
}

function createAuth() {
  const client = getMongoClient();
  const db = client.db(dbName);

  return betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    database: mongodbAdapter(db, { client }),
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    plugins: [
      admin({
        defaultRole: "customer",
        adminRoles: ["admin"],
        bannedUserMessage:
          "Your account has been blocked. Please contact the salon if you believe this is an error.",
        roles: {
          admin: adminAc,
          customer: userAc,
        },
      }),
    ],
  });
}

export function getAuth() {
  if (!globalForMongo.betterAuthInstance) {
    globalForMongo.betterAuthInstance = createAuth();
  }
  return globalForMongo.betterAuthInstance;
}

export const auth = new Proxy({} as ReturnType<typeof createAuth>, {
  get(_target, prop, _receiver) {
    const instance = getAuth() as unknown as Record<PropertyKey, unknown>;
    const value = instance[prop];
    if (typeof value === "function") {
      return (value as Function).bind(instance);
    }
    return value;
  },
});
