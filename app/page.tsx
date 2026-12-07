import service from "../service.mjs";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { db } = service.load();

  const projectTotals = await db.client.orm.public.Project.aggregate((a) => ({
    total: a.count(),
  }));
  const entryTotals = await db.client.orm.public.ProgressEntry.aggregate(
    (a) => ({ total: a.count() }),
  );
  const projects = await db.client.orm.public.Project
    .select("id", "code", "name", "client", "status", "createdAt")
    .orderBy((p) => p.createdAt.desc())
    .limit(20)
    .all();

  return (
    <main>
      <h1>OP Gupta Construction ERP</h1>
      <p className="subtitle">Dashboard</p>

      <div className="stats">
        <div className="stat">
          <div className="value">{projectTotals.total}</div>
          <div className="label">Projects</div>
        </div>
        <div className="stat">
          <div className="value">{entryTotals.total}</div>
          <div className="label">Progress entries</div>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="empty">
          No projects yet. Create one to see it on the dashboard.
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Client</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>{project.code}</td>
                <td>{project.name}</td>
                <td>{project.client ?? "—"}</td>
                <td>{project.status}</td>
                <td>{project.createdAt.toISOString().slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
