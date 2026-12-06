import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { getSession, Session } from "@/lib/auth";
import Contract, { IContract } from "@/models/Contract";

export async function loadOwnedContract(
  id: string
): Promise<{ contract: IContract; session: Session } | { response: NextResponse }> {
  const session = await getSession();
  if (!session) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (!mongoose.isValidObjectId(id)) return { response: NextResponse.json({ error: "Contract not found" }, { status: 404 }) };
  await dbConnect();
  const contract = await Contract.findOne({ _id: id, userId: session.userId });
  if (!contract) return { response: NextResponse.json({ error: "Contract not found" }, { status: 404 }) };
  return { contract, session };
}
