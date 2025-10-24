"use client";

import { api } from "~/trpc/react";

export default function APITestPage() {
  const { data: settings } = api.settings.getAll.useQuery();
  const { data: satuan } = api.masterData.getSatuanAll.useQuery();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">tRPC API Test</h1>
      
      <div className="mt-4 space-y-4">
        <div>
          <h2 className="font-semibold">Settings:</h2>
          <pre className="mt-2 bg-slate-100 p-2 text-sm">
            {JSON.stringify(settings, null, 2)}
          </pre>
        </div>

        <div>
          <h2 className="font-semibold">Satuan Count:</h2>
          <p>{satuan?.length ?? 0} satuan</p>
        </div>
      </div>
    </div>
  );
}