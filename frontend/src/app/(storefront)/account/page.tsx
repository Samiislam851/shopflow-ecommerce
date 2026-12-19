import type { Metadata } from "next";
import { AccountView } from "@/components/auth/AccountView";
import { Breadcrumb } from "@/components/common/Breadcrumb";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Account" }]} />
      <h1 className="mt-3 mb-6 text-3xl font-bold text-slate-900">Your account</h1>
      <AccountView />
    </div>
  );
}
