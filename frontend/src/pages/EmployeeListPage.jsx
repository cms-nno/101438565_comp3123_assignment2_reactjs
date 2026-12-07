import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Box,
  Button,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";

import ConfirmDialog from "../components/ConfirmDialog";
import EmployeeAvatar from "../components/EmployeeAvatar";
import PageHeader from "../components/PageHeader";
import QueryError from "../components/QueryError";
import { useNotify } from "../context/NotificationContext";
import { useDeleteEmployee, useEmployeeList } from "../hooks/useEmployees";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatSalary, fullName } from "../utils/format";

const EmployeeListPage = () => {
  const navigate = useNavigate();
  const notify = useNotify();

  // The active search lives in the URL (?department=..&position=..), so it
  // survives a page refresh and works with the browser's back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const department = searchParams.get("department") || "";
  const position = searchParams.get("position") || "";
  const isSearching = Boolean(department || position);

  // What the user is typing (applied only when they press Search).
  const [form, setForm] = useState({ department, position });

  const { data: employees = [], isPending, isFetching, error, refetch } = useEmployeeList({ department, position });
  const deleteEmployee = useDeleteEmployee();
  const [toDelete, setToDelete] = useState(null);

  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const handleSearch = (event) => {
    event.preventDefault();
    const next = {};
    if (form.department.trim()) next.department = form.department.trim();
    if (form.position.trim()) next.position = form.position.trim();
    setSearchParams(next);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  const handleClear = () => {
    setForm({ department: "", position: "" });
    setSearchParams({});
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  const handleDelete = () => {
    deleteEmployee.mutate(toDelete._id, {
      onSuccess: () => {
        notify(`${fullName(toDelete)} was deleted.`);
        setToDelete(null);
      },
      onError: (err) => {
        notify(getErrorMessage(err, "Could not delete the employee."), "error");
        setToDelete(null);
      },
    });
  };

  // TanStack Table column definitions: sorting and paging are done in the browser.
  const columns = useMemo(
    () => [
      {
        id: "name",
        header: "Name",
        accessorFn: (row) => fullName(row),
        cell: ({ row }) => (
          <Stack direction="row" spacing={1.5} alignItems="center">
            <EmployeeAvatar employee={row.original} size={36} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {fullName(row.original)}
            </Typography>
          </Stack>
        ),
      },
      { accessorKey: "email", header: "Email" },
      { accessorKey: "position", header: "Position" },
      { accessorKey: "department", header: "Department" },
      {
        accessorKey: "salary",
        header: "Salary",
        cell: ({ getValue }) => formatSalary(getValue()),
        meta: { align: "right" },
      },
      {
        accessorKey: "date_of_joining",
        header: "Joined",
        sortingFn: "datetime",
        accessorFn: (row) => new Date(row.date_of_joining),
        cell: ({ row }) => formatDate(row.original.date_of_joining),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => (
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Tooltip title="View">
              <IconButton component={RouterLink} to={`/employees/${row.original._id}`} size="small">
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit">
              <IconButton component={RouterLink} to={`/employees/${row.original._id}/edit`} size="small">
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton size="small" color="error" onClick={() => setToDelete(row.original)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: employees,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });

  const subtitle = isPending
    ? "Loading…"
    : isSearching
      ? `${employees.length} result${employees.length === 1 ? "" : "s"} for your search`
      : `${employees.length} employee${employees.length === 1 ? "" : "s"}`;

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle={subtitle}
        actions={
          <Button component={RouterLink} to="/employees/new" variant="contained" startIcon={<AddIcon />}>
            Add employee
          </Button>
        }
      />

      {/* Search by department and/or position */}
      <Paper component="form" onSubmit={handleSearch} sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <TextField
            label="Department"
            placeholder="e.g. IT"
            size="small"
            value={form.department}
            onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <TextField
            label="Position"
            placeholder="e.g. Developer"
            size="small"
            value={form.position}
            onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Button
              type="submit"
              variant="contained"
              startIcon={<SearchIcon />}
              disabled={!form.department.trim() && !form.position.trim()}
            >
              Search
            </Button>
            <Button onClick={handleClear} startIcon={<ClearIcon />} disabled={!isSearching && !form.department && !form.position}>
              Clear
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {error ? (
        <QueryError error={error} onRetry={refetch} />
      ) : (
        <Paper sx={{ overflow: "hidden" }}>
          {isFetching && <LinearProgress />}

          {!isPending && employees.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 8, px: 2 }}>
              <PeopleAltOutlinedIcon sx={{ fontSize: 56, color: "text.disabled" }} />
              <Typography variant="h6" sx={{ mt: 1 }}>
                {isSearching ? "No employees match your search" : "No employees yet"}
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                {isSearching ? "Try a different department or position." : "Add your first employee to get started."}
              </Typography>
              {isSearching ? (
                <Button onClick={handleClear}>Clear search</Button>
              ) : (
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate("/employees/new")}>
                  Add employee
                </Button>
              )}
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table size="medium" sx={{ minWidth: 860 }}>
                  <TableHead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <TableCell
                            key={header.id}
                            align={header.column.columnDef.meta?.align || "left"}
                            sx={{ fontWeight: 700, whiteSpace: "nowrap" }}
                            sortDirection={header.column.getIsSorted() || false}
                          >
                            {header.column.getCanSort() ? (
                              <TableSortLabel
                                active={Boolean(header.column.getIsSorted())}
                                direction={header.column.getIsSorted() || "asc"}
                                onClick={header.column.getToggleSortingHandler()}
                              >
                                {flexRender(header.column.columnDef.header, header.getContext())}
                              </TableSortLabel>
                            ) : (
                              flexRender(header.column.columnDef.header, header.getContext())
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableHead>
                  <TableBody>
                    {table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id} hover>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} align={cell.column.columnDef.meta?.align || "left"}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={employees.length}
                page={Math.min(pagination.pageIndex, Math.max(table.getPageCount() - 1, 0))}
                onPageChange={(_, page) => table.setPageIndex(page)}
                rowsPerPage={pagination.pageSize}
                onRowsPerPageChange={(event) => table.setPageSize(Number(event.target.value))}
                rowsPerPageOptions={[5, 10, 25, 50]}
              />
            </>
          )}
        </Paper>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee?"
        message={toDelete ? `${fullName(toDelete)} will be permanently removed, along with their picture.` : ""}
        loading={deleteEmployee.isPending}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
};

export default EmployeeListPage;
