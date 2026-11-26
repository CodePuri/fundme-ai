"use client";

import { Suspense } from "react";
import { useUser } from "@clerk/nextjs";

import { PageShell } from "@/components/app/page-shell";
import { Badge } from "@/components/ui/badge";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LogoImage } from "@/components/ui/logo-image";
import { Panel, PanelBody, PanelDescription, PanelHeader, PanelTitle } from "@/components/ui/panel";

import { BillingSettings } from "./billing";
import { EmailPreferencesSettings } from "./email-preferences";

export default function SettingsPage() {
  const { user, isLoaded } = useUser();

  const userEmail = isLoaded ? user?.primaryEmailAddress?.emailAddress || "Not provided" : "Loading...";
  const userName = isLoaded ? user?.fullName || user?.firstName || "Founder" : "Loading...";

  return (
    <PageShell>
      <div>
        <div className="eyebrow">Settings</div>
        <h1 className="mt-3 text-[38px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)]">
          Settings
        </h1>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-6">
          <Suspense
            fallback={
              <Panel>
                <PanelHeader className="block">
                  <PanelTitle>Submission Credits & Packages</PanelTitle>
                </PanelHeader>
                <PanelBody>
                  <p className="text-base sm:text-sm text-[var(--text-muted)]" role="status">
                    Loading filing credits…
                  </p>
                </PanelBody>
              </Panel>
            }
          >
            <BillingSettings />
          </Suspense>
          <EmailPreferencesSettings />
        </div>

        <div className="flex flex-col gap-6">
          <Panel>
            <PanelHeader className="block">
              <PanelTitle>Account Profile</PanelTitle>
              <PanelDescription>Authenticated founder identity verified through Clerk.</PanelDescription>
            </PanelHeader>
            <PanelBody className="grid gap-5">
              <Field>
                <FieldLabel>Full Name</FieldLabel>
                <Input className="text-base sm:text-sm" readOnly value={userName} />
              </Field>

              <Field>
                <FieldLabel>Primary Email</FieldLabel>
                <Input className="text-base sm:text-sm" readOnly value={userEmail} />
              </Field>

              <div className="rounded-[8px] bg-[var(--surface-subtle)] p-3 text-base sm:text-[13px] text-[var(--text-muted)] leading-relaxed">
                Your profile facts, pitch deck, and traction data are safely stored in your dedicated startup profile and only shared in approved application packets.
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader className="block">
              <div className="flex items-center justify-between">
                <PanelTitle>Connected Accounts</PanelTitle>
                <Badge tone="neutral">Self-Serve V1</Badge>
              </div>
              <PanelDescription>Third-party integrations and verified submission pathways.</PanelDescription>
            </PanelHeader>

            <PanelBody className="grid gap-4">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-3">
                  <LogoImage
                    domain="gmail.com"
                    fallbackColor="#EA4335"
                    fallbackText="G"
                    size={32}
                  />
                  <div>
                    <div className="text-[15px] font-medium text-[var(--text-primary)]">Email & Inbox Sync</div>
                    <div className="mt-1 text-base sm:text-[13px] text-[var(--text-muted)]">
                      Application deadline digests and receipts are dispatched directly via Brevo. Automated inbox scraping is disabled to guarantee zero data leakage.
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-3">
                  <LogoImage
                    domain="linkedin.com"
                    fallbackColor="#0077B5"
                    fallbackText="in"
                    size={32}
                  />
                  <div>
                    <div className="text-[15px] font-medium text-[var(--text-primary)]">Public Profiles</div>
                    <div className="mt-1 text-base sm:text-[13px] text-[var(--text-muted)]">
                      LinkedIn and website references are verified during intake and pinned to your confirmed startup dossier.
                    </div>
                  </div>
                </div>
              </div>
            </PanelBody>
          </Panel>
        </div>
      </div>
    </PageShell>
  );
}
