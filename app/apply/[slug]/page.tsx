import dbConnect from "@/lib/db";
import User from "@/models/User";
import PublicApplyClient from "./PublicApplyClient";
import { notFound } from "next/navigation";

export default async function PublicApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await dbConnect();

  // Find user by id or email prefix
  let targetUser = null;
  try {
    if (slug.match(/^[0-9a-fA-F]{24}$/)) {
      targetUser = await User.findById(slug);
    } else {
      targetUser = await User.findOne({ email: new RegExp(`^${slug}@`, "i") });
    }
  } catch (err) {
    // continue
  }

  if (!targetUser) {
    // If not found, check if any user exists to serve as demo host
    targetUser = await User.findOne();
  }

  if (!targetUser) {
    notFound();
  }

  return (
    <PublicApplyClient
      targetUserId={targetUser._id.toString()}
      serviceProviderName={targetUser.name}
    />
  );
}
