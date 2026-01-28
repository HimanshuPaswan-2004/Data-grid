import { DataGrid, DefaultTextEditor } from "./components/DataGrid";
import type { ColumnDef } from "./components/DataGrid";
import "./App.css";

type Row = { id: number; name: string; email: string };

const columns: ColumnDef<Row>[] = [
  { id: "id", header: "ID", accessor: "id", width: 80, minWidth: 50, visible: true, sortable: true, resizable: true },
  { id: "name", header: "Name", accessor: "name", width: 150, minWidth: 80, visible: true, sortable: true, resizable: true, editor: DefaultTextEditor },
  { id: "email", header: "Email", accessor: "email", width: 200, minWidth: 100, visible: true, sortable: true, resizable: true, editor: DefaultTextEditor },
];

const data: Row[] = [
  { id: 1, name: "Alice", email: "alice@example.com" },
  { id: 2, name: "Bob", email: "bob@example.com" },
  { id: 3, name: "Carol", email: "carol@example.com" },
];

function App() {
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <h1 className="mb-4 text-xl font-semibold">Data Grid (see Storybook for full demos)</h1>
      <div className="h-[400px]">
        <DataGrid columns={columns} data={data} />
      </div>
      <p className="mt-4 text-sm text-gray-600">
        Run <code>npm run storybook</code> for Scale50k, ValidationFailure, and a11y stories.
      </p>
    </div>
  );
}

export default App;
