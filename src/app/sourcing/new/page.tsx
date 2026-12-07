import { PageHeader } from "@/components/ui";
import { NewPartnerForm } from "./NewPartnerForm";

export default function NewPartnerPage() {
  return (
    <div>
      <PageHeader title="Add partner" subtitle="Add the organisation now; contacts and outreach can be added on the next screen." />
      <NewPartnerForm />
    </div>
  );
}
