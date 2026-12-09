import { FavoritesList } from "@/components/favorites-list";

export const metadata = { title: "Merkliste", robots: { index: false } };

export default function Page() {
  return (
    <div className="container-page py-10">
      <h1 className="text-4xl font-bold">Merkliste</h1>
      <p className="mt-2 mb-6 text-muted">Ohne Konto, nur in diesem Browser gespeichert.</p>
      <FavoritesList />
    </div>
  );
}
