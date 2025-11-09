import { DataProvider } from "@/context/DataContext";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <DataProvider>
      <Dashboard />
    </DataProvider>
  );
}
