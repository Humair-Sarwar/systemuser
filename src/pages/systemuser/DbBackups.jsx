import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Pagination,
  InputAdornment,
  Skeleton,
  Breadcrumbs,
  Link as MuiLink,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";
import CloudDownloadOutlinedIcon from "@mui/icons-material/CloudDownloadOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import BackupRoundedIcon from "@mui/icons-material/BackupRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import {
  getSystemBackupsApi,
  createSystemBackupApi,
  downloadSystemBackupApi,
  deleteSystemBackupApi,
  updateSystemBackupSettingsApi,
} from "../../utils/apis/APIs";
import { handleError, handleSuccess } from "../../toast";

const formatBytes = (bytes) => {
  const num = Number(bytes || 0);
  if (num <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(num) / Math.log(1024)));
  const val = num / Math.pow(1024, idx);
  return `${val.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
};

const formatDuration = (ms) => {
  const num = Number(ms || 0);
  if (!num) return "—";
  if (num < 1000) return `${num} ms`;
  return `${(num / 1000).toFixed(2)} s`;
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusChipProps = (status) => {
  if (status === "completed") {
    return {
      label: "Completed",
      sx: {
        bgcolor: "#f0fdf4",
        color: "#15803d",
        border: "1px solid #bbf7d0",
        fontWeight: 700,
        ".admin-dark-mode &": {
          bgcolor: "rgba(34, 197, 94, 0.16)",
          color: "#4ade80",
          borderColor: "rgba(34, 197, 94, 0.35)",
        },
      },
    };
  }
  if (status === "failed") {
    return {
      label: "Failed",
      sx: {
        bgcolor: "#fef2f2",
        color: "#dc2626",
        border: "1px solid #fecaca",
        fontWeight: 700,
        ".admin-dark-mode &": {
          bgcolor: "rgba(239, 68, 68, 0.16)",
          color: "#f87171",
          borderColor: "rgba(239, 68, 68, 0.35)",
        },
      },
    };
  }
  return {
    label: "Running",
    sx: {
      bgcolor: "#fffbeb",
      color: "#b45309",
      border: "1px solid #fde68a",
      fontWeight: 700,
      ".admin-dark-mode &": {
        bgcolor: "rgba(245, 158, 11, 0.16)",
        color: "#fbbf24",
        borderColor: "rgba(245, 158, 11, 0.35)",
      },
    },
  };
};

const DbBackups = () => {
  const [backups, setBackups] = useState([]);
  const [schemas, setSchemas] = useState([]);
  const [summary, setSummary] = useState({
    total_backups: 0,
    completed_count: 0,
    failed_count: 0,
    total_size_bytes: 0,
    last_backup: null,
    pg_dump_available: true,
  });
  const [settings, setSettings] = useState({
    auto_enabled: false,
    frequency: "daily",
    run_time: "02:00",
    retention_count: 10,
    default_scope: "full",
    default_format: "sql.gz",
    last_run_at: null,
  });

  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [newBackupForm, setNewBackupForm] = useState({
    scope: "full",
    schema_name: "public",
    format: "sql.gz",
    notes: "",
  });

  const [settingsForm, setSettingsForm] = useState({
    auto_enabled: false,
    frequency: "daily",
    run_time: "02:00",
    retention_count: 10,
    default_scope: "full",
    default_format: "sql.gz",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchBackups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSystemBackupsApi({
        page,
        per_page: 12,
        search: debouncedSearch || undefined,
        scope: scopeFilter || undefined,
        status: statusFilter || undefined,
      });

      if (res?.data?.status) {
        const data = res.data.data || {};
        const paginated = data.backups || {};
        setBackups(paginated.data || []);
        setTotalPages(paginated.last_page || 1);
        setSummary(data.summary || {});
        setSchemas(data.schemas || []);
        if (data.settings) {
          setSettings(data.settings);
          setSettingsForm({
            auto_enabled: Boolean(data.settings.auto_enabled),
            frequency: data.settings.frequency || "daily",
            run_time: data.settings.run_time || "02:00",
            retention_count: Number(data.settings.retention_count ?? 10),
            default_scope: data.settings.default_scope || "full",
            default_format: data.settings.default_format || "sql.gz",
          });
        }
      } else {
        handleError(res?.response?.data?.message || "Failed to load database backups.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, scopeFilter, statusFilter]);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  const handleCreateBackup = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = {
        scope: newBackupForm.scope,
        schema_name: newBackupForm.scope === "schema" ? newBackupForm.schema_name : null,
        format: newBackupForm.format,
        notes: newBackupForm.notes.trim() || null,
      };
      const res = await createSystemBackupApi(payload);
      if (res?.data?.status) {
        handleSuccess("Database backup created successfully.");
        setCreateDialogOpen(false);
        setNewBackupForm((prev) => ({ ...prev, notes: "" }));
        fetchBackups();
      } else {
        handleError(res?.response?.data?.message || "Failed to create database backup.");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (backup) => {
    setDownloadingId(backup.id);
    try {
      const res = await downloadSystemBackupApi(backup.id);
      if (res?.status === 200 && res?.data) {
        const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = blobUrl;
        link.setAttribute("download", backup.file_name);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
      } else {
        handleError(res?.response?.data?.message || "Failed to download backup file.");
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteSystemBackupApi(deleteTarget.id);
      if (res?.data?.status) {
        handleSuccess("Backup deleted successfully.");
        setDeleteTarget(null);
        fetchBackups();
      } else {
        handleError(res?.response?.data?.message || "Failed to delete backup.");
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await updateSystemBackupSettingsApi({
        ...settingsForm,
        retention_count: Number(settingsForm.retention_count) || 10,
      });
      if (res?.data?.status) {
        handleSuccess("Backup schedule settings updated.");
        setSettingsDialogOpen(false);
        fetchBackups();
      } else {
        handleError(res?.response?.data?.message || "Failed to update settings.");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const kpiCards = [
    {
      title: "Total Backups",
      value: summary.total_backups ?? 0,
      sub: `${summary.completed_count ?? 0} completed · ${summary.failed_count ?? 0} failed`,
      icon: <StorageRoundedIcon sx={{ fontSize: 22, color: "#1d4ed8" }} />,
      bg: "#eff6ff",
      border: "#bfdbfe",
    },
    {
      title: "Storage Used",
      value: formatBytes(summary.total_size_bytes),
      sub: "Private local vault (storage/app/backups)",
      icon: <BackupRoundedIcon sx={{ fontSize: 22, color: "#0f766e" }} />,
      bg: "#f0fdfa",
      border: "#99f6e4",
    },
    {
      title: "Last Completed Backup",
      value: summary.last_backup ? formatDateTime(summary.last_backup.created_at) : "Never",
      sub: summary.last_backup
        ? `${summary.last_backup.scope === "full" ? "Full DB" : summary.last_backup.schema_name} · ${formatBytes(summary.last_backup.size_bytes)}`
        : "Run your first backup now",
      icon: <CheckCircleOutlineRoundedIcon sx={{ fontSize: 22, color: "#15803d" }} />,
      bg: "#f0fdf4",
      border: "#bbf7d0",
    },
    {
      title: "Auto Schedule",
      value: settings.auto_enabled
        ? `${settings.frequency === "weekly" ? "Weekly" : "Daily"} at ${settings.run_time}`
        : "Manual Only",
      sub: `Retention: keep last ${settings.retention_count ?? 10} backups`,
      icon: <ScheduleRoundedIcon sx={{ fontSize: 22, color: "#7c3aed" }} />,
      bg: "#f5f3ff",
      border: "#ddd6fe",
    },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 0.5 }}>
            <MuiLink underline="hover" color="inherit" href="/systermuser/dashboard" sx={{ fontSize: "12.5px" }}>
              Dashboard
            </MuiLink>
            <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#0f172a" }}>
              Database Backups
            </Typography>
          </Breadcrumbs>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#0f172a", letterSpacing: "-0.3px" }}>
            Database Backups
          </Typography>
          <Typography sx={{ fontSize: "13px", color: "#64748b" }}>
            Create, verify, schedule, and download PostgreSQL full or tenant-schema backups.
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            startIcon={<ScheduleRoundedIcon />}
            onClick={() => setSettingsDialogOpen(true)}
            sx={{
              borderColor: "#cbd5e1",
              color: "#334155",
              bgcolor: "#ffffff",
              fontWeight: 600,
              textTransform: "none",
              borderRadius: "10px",
              px: 2,
              "&:hover": { borderColor: "#0f172a", bgcolor: "#f8fafc" },
            }}
          >
            Schedule & Retention
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{
              bgcolor: "#dc2626",
              color: "#ffffff",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: "10px",
              px: 2.25,
              boxShadow: "0 4px 12px rgba(220, 38, 38, 0.25)",
              "&:hover": { bgcolor: "#b91c1c" },
            }}
          >
            Create Backup Now
          </Button>
        </Box>
      </Box>

      {!summary.pg_dump_available && (
        <Alert severity="warning" sx={{ borderRadius: "10px" }}>
          <code>pg_dump</code> binary was not detected on the server. Set <code>PG_DUMP_PATH</code> in{" "}
          <code>.env</code> to enable PostgreSQL dumps.
        </Alert>
      )}

      {/* KPI Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" },
          gap: 1.75,
        }}
      >
        {kpiCards.map((card) => (
          <Paper
            key={card.title}
            elevation={0}
            sx={{
              p: 2,
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              bgcolor: "#ffffff",
              display: "flex",
              alignItems: "flex-start",
              gap: 1.5,
            }}
          >
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "10px",
                bgcolor: card.bg,
                border: `1px solid ${card.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                ".admin-dark-mode &": {
                  bgcolor: "rgba(37, 99, 235, 0.14)",
                  borderColor: "rgba(59, 130, 246, 0.28)",
                },
              }}
            >
              {card.icon}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>
                {card.title}
              </Typography>
              <Typography
                sx={{
                  fontSize: "16px",
                  fontWeight: 800,
                  color: "#0f172a",
                  mt: 0.25,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {card.value}
              </Typography>
              <Typography sx={{ fontSize: "11.5px", color: "#64748b", mt: 0.25 }}>
                {card.sub}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Box>

      {/* Filters & Table */}
      <Paper elevation={0} sx={{ borderRadius: "12px", border: "1px solid #e2e8f0", bgcolor: "#ffffff", overflow: "hidden" }}>
        <Box
          sx={{
            p: 2,
            borderBottom: "1px solid #f1f5f9",
            display: "flex",
            gap: 1.5,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <TextField
            size="small"
            placeholder="Search file name, schema, creator or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1, minWidth: "240px" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: "#94a3b8" }} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            size="small"
            value={scopeFilter}
            onChange={(e) => {
              setScopeFilter(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: "150px" }}
            SelectProps={{ displayEmpty: true }}
          >
            <MenuItem value="">All Scopes</MenuItem>
            <MenuItem value="full">Full Database</MenuItem>
            <MenuItem value="schema">Tenant Schema</MenuItem>
          </TextField>

          <TextField
            select
            size="small"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            sx={{ minWidth: "145px" }}
            SelectProps={{ displayEmpty: true }}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="running">Running</MenuItem>
            <MenuItem value="failed">Failed</MenuItem>
          </TextField>

          <Tooltip title="Refresh">
            <IconButton
              onClick={fetchBackups}
              sx={{ border: "1px solid #e2e8f0", borderRadius: "8px", color: "#475569" }}
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: "#f8fafc" }}>
                <TableCell sx={{ fontWeight: 700, color: "#475569", py: 1.4 }}>Backup File</TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Scope</TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Format / Trigger</TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Size / Time</TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Created</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: "#475569" }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    {Array.from({ length: 7 }).map((__, cIdx) => (
                      <TableCell key={cIdx} sx={{ py: 1.75 }}>
                        <Skeleton height={22} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : backups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <StorageRoundedIcon sx={{ fontSize: 40, color: "#cbd5e1", mb: 1 }} />
                    <Typography sx={{ fontWeight: 700, color: "#475569", fontSize: "14px" }}>
                      No database backups found
                    </Typography>
                    <Typography sx={{ color: "#94a3b8", fontSize: "12.5px", mt: 0.5 }}>
                      Click "Create Backup Now" to generate your first PostgreSQL snapshot.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                backups.map((b) => {
                  const chip = statusChipProps(b.status);
                  return (
                    <TableRow key={b.id} hover>
                      <TableCell sx={{ py: 1.5 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>
                          {b.file_name}
                        </Typography>
                        {b.checksum && (
                          <Typography sx={{ fontSize: "11px", color: "#64748b", fontFamily: "monospace" }}>
                            SHA-256: {b.checksum.slice(0, 16)}...
                          </Typography>
                        )}
                        {b.notes && (
                          <Typography sx={{ fontSize: "11.5px", color: "#475569", mt: 0.25 }}>
                            {b.notes}
                          </Typography>
                        )}
                        {b.status === "failed" && b.error_message && (
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.4, color: "#dc2626" }}>
                            <ErrorOutlineRoundedIcon sx={{ fontSize: 14 }} />
                            <Typography sx={{ fontSize: "11px" }}>{b.error_message}</Typography>
                          </Box>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={b.scope === "full" ? "Full DB" : b.schema_name || "Schema"}
                          sx={{
                            fontSize: "11px",
                            fontWeight: 700,
                            bgcolor: b.scope === "full" ? "#eff6ff" : "#f5f3ff",
                            color: b.scope === "full" ? "#1d4ed8" : "#6d28d9",
                            ".admin-dark-mode &": {
                              bgcolor:
                                b.scope === "full"
                                  ? "rgba(59, 130, 246, 0.16)"
                                  : "rgba(139, 92, 246, 0.16)",
                              color: b.scope === "full" ? "#60a5fa" : "#a78bfa",
                              border:
                                b.scope === "full"
                                  ? "1px solid rgba(59, 130, 246, 0.35)"
                                  : "1px solid rgba(139, 92, 246, 0.35)",
                            },
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#334155", textTransform: "uppercase" }}>
                          {b.format}
                        </Typography>
                        <Typography sx={{ fontSize: "11px", color: "#64748b", textTransform: "capitalize" }}>
                          {b.trigger_type}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>
                          {formatBytes(b.size_bytes)}
                        </Typography>
                        <Typography sx={{ fontSize: "11px", color: "#64748b" }}>
                          {formatDuration(b.duration_ms)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" {...chip} sx={{ ...chip.sx, fontSize: "11px" }} />
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: "12px", fontWeight: 600, color: "#0f172a" }}>
                          {formatDateTime(b.created_at)}
                        </Typography>
                        <Typography sx={{ fontSize: "11px", color: "#64748b" }}>
                          by {b.created_by_name || "System"}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                          <Tooltip title={b.status === "completed" ? "Download Backup" : "Unavailable"}>
                            <span>
                              <IconButton
                                size="small"
                                disabled={b.status !== "completed" || downloadingId === b.id}
                                onClick={() => handleDownload(b)}
                                sx={{
                                  color: "#1d4ed8",
                                  bgcolor: "#eff6ff",
                                  borderRadius: "8px",
                                  "&:hover": { bgcolor: "#dbeafe" },
                                }}
                              >
                                {downloadingId === b.id ? (
                                  <CircularProgress size={16} />
                                ) : (
                                  <CloudDownloadOutlinedIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Delete Backup">
                            <IconButton
                              size="small"
                              onClick={() => setDeleteTarget(b)}
                              sx={{
                                color: "#dc2626",
                                bgcolor: "#fef2f2",
                                borderRadius: "8px",
                                "&:hover": { bgcolor: "#fee2e2" },
                              }}
                            >
                              <DeleteOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {totalPages > 1 && (
          <Box sx={{ p: 2, display: "flex", justifyContent: "flex-end", borderTop: "1px solid #f1f5f9" }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_, val) => setPage(val)}
              color="primary"
              size="small"
            />
          </Box>
        )}
      </Paper>

      {/* Create Backup Modal */}
      <Dialog open={createDialogOpen} onClose={() => !creating && setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleCreateBackup}>
          <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800 }}>
            Create Database Backup
            <IconButton size="small" onClick={() => !creating && setCreateDialogOpen(false)}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              select
              label="Backup Scope"
              size="small"
              fullWidth
              value={newBackupForm.scope}
              onChange={(e) => setNewBackupForm((prev) => ({ ...prev, scope: e.target.value }))}
            >
              <MenuItem value="full">Full Database (All Schemas & Businesses)</MenuItem>
              <MenuItem value="schema">Specific Schema (System or Single Tenant)</MenuItem>
            </TextField>

            {newBackupForm.scope === "schema" && (
              <TextField
                select
                label="Select Schema"
                size="small"
                fullWidth
                value={newBackupForm.schema_name}
                onChange={(e) => setNewBackupForm((prev) => ({ ...prev, schema_name: e.target.value }))}
              >
                {schemas.map((s) => (
                  <MenuItem key={s.schema_name} value={s.schema_name}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              select
              label="Backup Format"
              size="small"
              fullWidth
              value={newBackupForm.format}
              onChange={(e) => setNewBackupForm((prev) => ({ ...prev, format: e.target.value }))}
            >
              <MenuItem value="sql.gz">Compressed Plain SQL (.sql.gz)</MenuItem>
              <MenuItem value="dump">PostgreSQL Custom Archive (.dump)</MenuItem>
            </TextField>

            <TextField
              label="Notes (Optional)"
              size="small"
              multiline
              rows={2}
              fullWidth
              placeholder="e.g. Pre-release snapshot before migration"
              value={newBackupForm.notes}
              onChange={(e) => setNewBackupForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setCreateDialogOpen(false)} disabled={creating} sx={{ textTransform: "none" }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={creating}
              startIcon={creating ? <CircularProgress size={16} color="inherit" /> : <BackupRoundedIcon />}
              sx={{
                bgcolor: "#dc2626",
                fontWeight: 700,
                textTransform: "none",
                "&:hover": { bgcolor: "#b91c1c" },
              }}
            >
              {creating ? "Creating Backup..." : "Start Backup"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Schedule & Retention Modal */}
      <Dialog open={settingsDialogOpen} onClose={() => !savingSettings && setSettingsDialogOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSaveSettings}>
          <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800 }}>
            Backup Schedule & Retention
            <IconButton size="small" onClick={() => !savingSettings && setSettingsDialogOpen(false)}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={settingsForm.auto_enabled}
                  onChange={(e) => setSettingsForm((prev) => ({ ...prev, auto_enabled: e.target.checked }))}
                  color="error"
                />
              }
              label="Enable Automatic Scheduled Backups"
            />

            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
              <TextField
                select
                label="Frequency"
                size="small"
                value={settingsForm.frequency}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, frequency: e.target.value }))}
              >
                <MenuItem value="daily">Daily</MenuItem>
                <MenuItem value="weekly">Weekly</MenuItem>
              </TextField>

              <TextField
                label="Preferred Time (24h)"
                type="time"
                size="small"
                value={settingsForm.run_time}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, run_time: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Box>

            <TextField
              label="Retention Count (Max Completed Backups Kept)"
              type="number"
              size="small"
              inputProps={{ min: 1, max: 365 }}
              value={settingsForm.retention_count}
              onChange={(e) => setSettingsForm((prev) => ({ ...prev, retention_count: e.target.value }))}
              helperText="Older completed backups beyond this count are automatically pruned."
            />

            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
              <TextField
                select
                label="Default Scope"
                size="small"
                value={settingsForm.default_scope}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, default_scope: e.target.value }))}
              >
                <MenuItem value="full">Full Database</MenuItem>
                <MenuItem value="schema">Public Schema Only</MenuItem>
              </TextField>

              <TextField
                select
                label="Default Format"
                size="small"
                value={settingsForm.default_format}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, default_format: e.target.value }))}
              >
                <MenuItem value="sql.gz">Compressed SQL (.sql.gz)</MenuItem>
                <MenuItem value="dump">Custom Archive (.dump)</MenuItem>
              </TextField>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setSettingsDialogOpen(false)} disabled={savingSettings} sx={{ textTransform: "none" }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={savingSettings}
              sx={{
                bgcolor: "#dc2626",
                fontWeight: 700,
                textTransform: "none",
                "&:hover": { bgcolor: "#b91c1c" },
              }}
            >
              {savingSettings ? "Saving..." : "Save Settings"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 800, color: "#dc2626" }}>
          <WarningAmberRoundedIcon /> Delete Backup
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: "13.5px", color: "#334155" }}>
            Are you sure you want to permanently delete <strong>{deleteTarget?.file_name}</strong>? This removes the
            backup file from storage and cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
            sx={{
              textTransform: "none",
              ".admin-dark-mode &": {
                color: "#cbd5e1",
                bgcolor: "#1e293b",
                border: "1px solid #334155",
                "&:hover": { bgcolor: "#334155" },
              },
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting}
            onClick={handleDelete}
            sx={{ fontWeight: 700, textTransform: "none" }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DbBackups;
