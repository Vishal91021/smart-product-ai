import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { productsTable } from "@workspace/db";
import { eq, ilike, or, gte, lte, desc, sql } from "drizzle-orm";
import {
  ListProductsQueryParams,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";
import { analyzeProductImage } from "../../lib/geminiAnalyzer";

const router = Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP, and GIF images are allowed"));
    }
  },
});

function getImageUrl(req: any, filename: string): string {
  const host = req.get("host") || "localhost";
  const protocol = req.protocol || "http";
  return `${protocol}://${host}/api/uploads/${filename}`;
}

router.use("/uploads/:filename", (req, res) => {
  const filename = req.params.filename;
  const safeName = path.basename(filename);
  const filePath = path.join(uploadDir, safeName);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.sendFile(filePath);
});

router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No image file provided" });
      return;
    }

    const auth = getAuth(req);
    const userId = auth?.userId ?? null;

    const imageBuffer = fs.readFileSync(req.file.path);
    const imageBase64 = imageBuffer.toString("base64");
    const mimeType = req.file.mimetype;

    const analysis = await analyzeProductImage(imageBase64, mimeType);

    const imageUrl = getImageUrl(req, req.file.filename);

    const [product] = await db
      .insert(productsTable)
      .values({
        imageUrl,
        productName: analysis.productName,
        category: analysis.category,
        description: analysis.description,
        confidenceScore: analysis.confidenceScore,
        userId,
      })
      .returning();

    res.status(201).json(product);
  } catch (err: any) {
    req.log.error({ err }, "Failed to analyze product");
    res.status(500).json({ error: err?.message || "Failed to analyze product image" });
  }
});

router.get("/products", async (req, res) => {
  try {
    const { search, category, dateFrom, dateTo } = ListProductsQueryParams.parse(req.query);

    const conditions = [];

    if (search) {
      conditions.push(
        or(
          ilike(productsTable.productName, `%${search}%`),
          ilike(productsTable.category, `%${search}%`),
        ),
      );
    }
    if (category) {
      conditions.push(ilike(productsTable.category, `%${category}%`));
    }
    if (dateFrom) {
      conditions.push(gte(productsTable.createdAt, new Date(dateFrom)));
    }
    if (dateTo) {
      conditions.push(lte(productsTable.createdAt, new Date(dateTo)));
    }

    const products = await db.query.productsTable.findMany({
      where: conditions.length > 0 ? (t, { and }) => and(...(conditions as any)) : undefined,
      orderBy: [desc(productsTable.createdAt)],
    });

    res.json(products);
  } catch (err: any) {
    req.log.error({ err }, "Failed to list products");
    res.status(500).json({ error: err?.message || "Failed to list products" });
  }
});

router.get("/products/categories", async (req, res) => {
  try {
    const rows = await db
      .selectDistinct({ category: productsTable.category })
      .from(productsTable)
      .orderBy(productsTable.category);
    res.json(rows.map((r) => r.category));
  } catch (err: any) {
    req.log.error({ err }, "Failed to list categories");
    res.status(500).json({ error: err?.message || "Failed to list categories" });
  }
});

router.get("/dashboard/stats", async (req, res) => {
  try {
    const totalResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(productsTable);
    const totalProducts = totalResult[0]?.count ?? 0;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(productsTable)
      .where(gte(productsTable.createdAt, sevenDaysAgo));
    const recentUploads = recentResult[0]?.count ?? 0;

    const topCategoriesResult = await db
      .select({
        category: productsTable.category,
        count: sql<number>`count(*)::int`,
      })
      .from(productsTable)
      .groupBy(productsTable.category)
      .orderBy(desc(sql`count(*)`))
      .limit(5);

    const avgResult = await db
      .select({ avg: sql<number>`coalesce(avg(confidence_score), 0)` })
      .from(productsTable);
    const avgConfidence = Number(avgResult[0]?.avg ?? 0);

    res.json({
      totalProducts,
      recentUploads,
      topCategories: topCategoriesResult,
      avgConfidence,
    });
  } catch (err: any) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: err?.message || "Failed to get dashboard stats" });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const { id } = GetProductParams.parse({ id: Number(req.params.id) });
    const product = await db.query.productsTable.findFirst({
      where: eq(productsTable.id, id),
    });
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.json(product);
  } catch (err: any) {
    req.log.error({ err }, "Failed to get product");
    res.status(500).json({ error: err?.message || "Failed to get product" });
  }
});

router.put("/products/:id", async (req, res) => {
  try {
    const { id } = UpdateProductParams.parse({ id: Number(req.params.id) });
    const body = UpdateProductBody.parse(req.body);

    const existing = await db.query.productsTable.findFirst({
      where: eq(productsTable.id, id),
    });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const updateData: Partial<typeof productsTable.$inferInsert> = {};
    if (body.productName !== undefined) updateData.productName = body.productName;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.description !== undefined) updateData.description = body.description;

    const [updated] = await db
      .update(productsTable)
      .set(updateData)
      .where(eq(productsTable.id, id))
      .returning();

    res.json(updated);
  } catch (err: any) {
    req.log.error({ err }, "Failed to update product");
    res.status(500).json({ error: err?.message || "Failed to update product" });
  }
});

router.delete("/products/:id", async (req, res) => {
  try {
    const { id } = DeleteProductParams.parse({ id: Number(req.params.id) });
    const existing = await db.query.productsTable.findFirst({
      where: eq(productsTable.id, id),
    });
    if (!existing) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.status(204).send();
  } catch (err: any) {
    req.log.error({ err }, "Failed to delete product");
    res.status(500).json({ error: err?.message || "Failed to delete product" });
  }
});

export default router;
