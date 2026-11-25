import { redirect } from "next/navigation";

export default async function AccountSavePage({
  searchParams,
}: {
  searchParams: Promise<{ claim_token?: string }>;
}) {
  const params = await searchParams;
  const claimToken = params.claim_token?.trim();
  const previewTarget = claimToken
    ? `/app/preview?claim_token=${encodeURIComponent(claimToken)}`
    : "/app/preview";
  redirect(`/sign-up?redirect_url=${encodeURIComponent(previewTarget)}`);
}
