import { useState, useEffect, useMemo } from "react";
import { PhoneData } from "@/components/ui/phone-input";
import { isValidPhoneNumber } from "react-phone-number-input";

export function useOnboardingForm() {
  const [hasHydrated, setHasHydrated] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [linkedIn, setLinkedIn] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [xUrl, setXUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneData, setPhoneData] = useState<PhoneData | null>(null);
  const [hasImported, setHasImported] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [fileMeta, setFileMeta] = useState<{name: string; size: number; type: string}[]>([]);

  // Hydrate from local storage
  useEffect(() => {
    const saved = localStorage.getItem("fundme_onboarding_draft");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.name) setName(parsed.name);
        if (parsed.role) setRole(parsed.role);
        if (parsed.companyName) setCompanyName(parsed.companyName);
        if (parsed.email) setEmail(parsed.email);
        if (parsed.linkedIn) setLinkedIn(parsed.linkedIn);
        if (parsed.websiteUrl) setWebsiteUrl(parsed.websiteUrl);
        if (parsed.xUrl) setXUrl(parsed.xUrl);
        if (parsed.notes) setNotes(parsed.notes);
        if (parsed.imported) setHasImported(parsed.imported);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.phoneData) setPhoneData(parsed.phoneData);
      } catch (e) {
        console.error("Failed to parse onboarding draft", e);
      }
    }
    setHasHydrated(true);
  }, []);

  // Sync to local storage
  useEffect(() => {
    if (!hasHydrated) return;
    localStorage.setItem(
      "fundme_onboarding_draft",
      JSON.stringify({
        name,
        role,
        companyName,
        email,
        linkedIn,
        websiteUrl,
        xUrl,
        notes,
        files: [],
        imported: hasImported,
        phone,
        phoneData
      })
    );
  }, [hasHydrated, name, role, companyName, email, linkedIn, websiteUrl, xUrl, notes, hasImported, phone, phoneData]);

  // Derived state (validation, placeholders, etc.)
  const firstName = useMemo(() => {
    if (!name) return "";
    const [first] = name.trim().split(" ");
    return first;
  }, [name]);

  const letterCount = useMemo(() => {
    return notes ? notes.length : 0;
  }, [notes]);

  const placeholderText = "Describe your idea naturally.\nWhat problem are you solving?\nWho is it for?\nWhy you?\nWhy now?";

  // Validation
  const isEmailValid = useMemo(() => {
    if (!email.trim()) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }, [email]);

  const isWebsiteValid = useMemo(() => {
    if (!websiteUrl.trim()) return true;
    try {
      new URL(websiteUrl.startsWith("http") ? websiteUrl : `https://${websiteUrl}`);
      return true;
    } catch {
      return false;
    }
  }, [websiteUrl]);

  const isLinkedInValid = useMemo(() => {
    if (!linkedIn.trim()) return true;
    return linkedIn.toLowerCase().includes("linkedin.com/");
  }, [linkedIn]);

  const isXValid = useMemo(() => {
    if (!xUrl.trim()) return true;
    return xUrl.toLowerCase().includes("twitter.com/") || xUrl.toLowerCase().includes("x.com/");
  }, [xUrl]);

  const isPhoneValid = useMemo(() => {
    if (!phone) return true;
    return isValidPhoneNumber(phone);
  }, [phone]);

  const isStep1Valid = useMemo(() => {
    return (
      name.trim().length > 0 &&
      role.trim().length > 0 &&
      companyName.trim().length > 0 &&
      isEmailValid &&
      isWebsiteValid &&
      isLinkedInValid &&
      isXValid &&
      isPhoneValid
    );
  }, [name, role, companyName, isEmailValid, isWebsiteValid, isLinkedInValid, isXValid, isPhoneValid]);

  return {
    // Form fields
    name, setName,
    role, setRole,
    companyName, setCompanyName,
    email, setEmail,
    linkedIn, setLinkedIn,
    websiteUrl, setWebsiteUrl,
    xUrl, setXUrl,
    notes, setNotes,
    voiceTranscript, setVoiceTranscript,
    phone, setPhone,
    phoneData, setPhoneData,
    hasImported, setHasImported,
    files, setFiles,
    fileMeta, setFileMeta,
    hasHydrated,

    // Derived
    firstName,
    letterCount,
    placeholderText,
    isStep1Valid,
    isEmailValid,
    isWebsiteValid,
    isLinkedInValid,
    isXValid,
    isPhoneValid
  };
}
