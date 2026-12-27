import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const itemSchema = new Schema(
  { id: { type: String, required: true, unique: true } },
  { strict: false, versionKey: false }
);
const metadataSchema = new Schema(
  { key: { type: String, required: true, unique: true } },
  { versionKey: false }
);
const Inspection = model('Inspection', itemSchema, 'inspections');
const Category = model('Category', itemSchema, 'categories');
const Metadata = model('Metadata', metadataSchema, 'app_metadata');

let connectionPromise;
let bootstrapPromise;

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error('Missing MONGODB_URI environment variable.');

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI).finally(() => {
      connectionPromise = undefined;
    });
  }
  await connectionPromise;
}

const toApiItems = (items) => items.map((item) => {
  const { _id, ...data } = item;
  return data;
});

function validateItems(items) {
  if (!Array.isArray(items) || items.some((item) => !item || typeof item.id !== 'string')) {
    const error = new Error('Expected an array of objects with string IDs.');
    error.status = 400;
    throw error;
  }
}

async function replaceCollection(collection, items) {
  validateItems(items);
  if (items.length > 0) {
    await collection.bulkWrite(
      items.map((item) => ({
        replaceOne: { filter: { id: item.id }, replacement: item, upsert: true },
      }))
    );
    await collection.deleteMany({ id: { $nin: items.map((item) => item.id) } });
  } else {
    await collection.deleteMany({});
  }
}

async function getItems(collection) {
  return toApiItems(await collection.find().select({ _id: 0 }).lean());
}

async function bootstrap(records, categories) {
  validateItems(records);
  validateItems(categories);

  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const initialized = await Metadata.exists({ key: 'initial-data' });
      if (initialized) return;
      if ((await Inspection.countDocuments()) === 0) {
        await replaceCollection(Inspection, records);
      }
      if ((await Category.countDocuments()) === 0) {
        await replaceCollection(Category, categories);
      }
      await Metadata.updateOne(
        { key: 'initial-data' },
        { $setOnInsert: { key: 'initial-data' } },
        { upsert: true }
      );
    })();
  }

  try {
    await bootstrapPromise;
  } catch (error) {
    bootstrapPromise = undefined;
    throw error;
  }
}

export async function handleApi(request, response) {
  try {
    await connectToDatabase();
    const url = new URL(request.originalUrl ?? request.url ?? '/', 'http://localhost');
    const path = url.pathname.replace(/\/$/, '') || '/';
    const method = request.method?.toUpperCase();

    if (path === '/api/health' && method === 'GET') {
      response.json({ status: 'ok', database: 'connected' });
      return;
    }
    if (path === '/api/bootstrap' && method === 'POST') {
      const { records, categories } = request.body ?? {};
      await bootstrap(records, categories);
      response.json({
        records: await getItems(Inspection),
        categories: await getItems(Category),
      });
      return;
    }
    if (path === '/api/records' && method === 'GET') {
      response.json(await getItems(Inspection));
      return;
    }
    if (path === '/api/records' && method === 'PUT') {
      await replaceCollection(Inspection, request.body);
      response.json(await getItems(Inspection));
      return;
    }
    if (path === '/api/categories' && method === 'GET') {
      response.json(await getItems(Category));
      return;
    }
    if (path === '/api/categories' && method === 'PUT') {
      await replaceCollection(Category, request.body);
      response.json(await getItems(Category));
      return;
    }
    response.status(404).json({ error: 'API route not found.' });
  } catch (error) {
    console.error(error);
    response.status(error.status ?? 500).json({
      error: error.status ? error.message : 'The API could not complete the request.',
    });
  }
}