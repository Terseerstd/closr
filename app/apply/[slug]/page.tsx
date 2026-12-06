import dbConnect from "@/lib/db";
import User from "@/models/User";
import PublicApplyClient from "./PublicApplyClient";
import { notFound } from "next/navigation";
import { HANDLE_PATTERN } from "@/lib/handle";

export default async function PublicApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await dbConnect();

  // /apply/<handle>, or /apply/<userId> for links shared before handles existed.
  const lookup = /^[0-9a-fA-F]{24}$/.test(slug)
    ? { _id: slug }
    : HANDLE_PATTERN.test(slug.toLowerCase())
      ? { handle: slug.toLowerCase() }
      : null;

  const targetUser = lookup ? await User.findOne({ ...lookup, isVerified: true }).select("name businessName") : null;

  if (!targetUser) {
    notFound();
  }

  return (
    <PublicApplyClient
      targetUserId={targetUser._id.toString()}
      serviceProviderName={targetUser.businessName || targetUser.name}
    />
  );
}
