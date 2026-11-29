import type { ClientReadRequest } from "@openfga/sdk";
import openFga from "../openfga/client.ts";

export default async function readAllTuples(body: ClientReadRequest) {
  const tuples = [];
  let continuationToken: string | undefined;

  do {
    const res = await openFga.read(body, {
      pageSize: 100,
      ...(continuationToken && { continuationToken }),
    });
    tuples.push(...res.tuples);
    continuationToken = res.continuation_token; // "" on the last page
  } while (continuationToken);

  return tuples;
}
