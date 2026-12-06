import { notFound } from "next/navigation";
import dbConnect from "@/lib/db";
import Contract from "@/models/Contract";
import { getSession } from "@/lib/auth";
import { hashContract, toPublicContract } from "@/lib/contracts";
import PublicContractClient from "./PublicContractClient";

export const metadata = { title: "Agreement", robots: { index: false } };

export default async function ContractPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await dbConnect();
  const contract = await Contract.findOne({ publicSlug: slug });
  if (!contract) notFound();

  const session = await getSession();
  const isOwner = session?.userId === String(contract.userId);
  if (contract.status === "draft" && !isOwner) notFound();

  return (
    <PublicContractClient
      contract={toPublicContract(contract)}
      contentHash={hashContract(contract)}
      ownerPreview={isOwner}
    />
  );
}
