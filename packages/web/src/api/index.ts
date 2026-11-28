import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { auth } from "./routes/auth";
import { products } from "./routes/products";
import { stock } from "./routes/stock";
import { sales } from "./routes/sales";
import { cashup } from "./routes/cashup";
import { reports } from "./routes/reports";
import { customers } from "./routes/customers";
import { suppliers } from "./routes/suppliers";
import { purchases } from "./routes/purchases";
import { expenses } from "./routes/expenses";
import { profit } from "./routes/profit";
import { audit } from "./routes/audit";
import { stocktake } from "./routes/stocktake";
import { productPhotoResponse } from "./util/product-photo";
import { practice } from "./routes/practice";
import { settings } from "./routes/settings";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router. Typed end-to-end via the web client (src/web/lib/api.ts).
export const router = {
  ping,
  auth,
  products,
  stock,
  sales,
  cashup,
  reports,
  customers,
  suppliers,
  purchases,
  expenses,
  profit,
  audit,
  stocktake,
  settings,
  practice,
};

export type AppRouter = typeof router;
/** Typed client for the router. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
app.get("/api/product-photos/:key", (c) => productPhotoResponse(c.req.param("key")));

export default app;
