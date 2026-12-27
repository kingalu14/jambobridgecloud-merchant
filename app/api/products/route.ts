import { getProductsForCompany } from "../proxy/product";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const products = await getProductsForCompany();
    return NextResponse.json(products);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
