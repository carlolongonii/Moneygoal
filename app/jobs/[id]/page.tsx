import { getJob } from "../../../lib/db";
import { notFound } from "next/navigation";
import JobDetailClient from "./JobDetailClient";

export default async function JobDetailPage({
  params,
}: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const job = getJob(Number(id));
  if (!job) notFound();

  return <JobDetailClient initialJob={job} />;
}
