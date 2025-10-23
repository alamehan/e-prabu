import { db } from "~/server/db";

export default async function DBTestPage() {
  const userCount = await db.user.count();
  const roleCount = await db.role.count();
  const satuanCount = await db.masterSatuan.count();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Database Connection Test</h1>
      <ul className="mt-4 space-y-2">
        <li>Users: {userCount}</li>
        <li>Roles: {roleCount}</li>
        <li>Satuan: {satuanCount}</li>
      </ul>
    </div>
  );
}