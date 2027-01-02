import { z } from "zod";
import { ProductSchema } from "./catalogue";
import { ProductPriceSchema } from "./price-guide";

export const ProductMatchSchema = ProductSchema.pick({ idProduct: true, name: true });
export type ProductMatch = z.infer<typeof ProductMatchSchema>;

export const PricePointSchema = ProductPriceSchema.omit({ idProduct: true }).extend({ day: z.iso.date() });
export type PricePoint = z.infer<typeof PricePointSchema>;
