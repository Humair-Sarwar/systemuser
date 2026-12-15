import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputBase,
  Paper,
  Popover,
  Tooltip,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getSystemDashboardStatsApi } from "../utils/apis/APIs";

// Icons
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import TuneIcon from "@mui/icons-material/Tune";
import CloseIcon from "@mui/icons-material/Close";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import LocationCityOutlinedIcon from "@mui/icons-material/LocationCityOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import RefreshIcon from "@mui/icons-material/Refresh";

const THEME_STORAGE_KEY = "themeMode";
const READ_NOTIF_STORAGE_KEY = "systemuser_read_notifications";

const SYSTEM_SEARCH_ITEMS = [
  {
    label: "Dashboard",
    description: "Overview, active stores & platform analytics",
    path: "/systermuser/dashboard",
    keywords: "home analytics stats overview",
    icon: DashboardOutlinedIcon,
  },
  {
    label: "Users",
    description: "Business owners, website users & account status",
    path: "/systermuser/users",
    keywords: "customers vendors owners accounts staff",
    icon: PeopleOutlineIcon,
  },
  {
    label: "Businesses",
    description: "Manage stores, branches & vendor setups",
    path: "/systermuser/businesses",
    keywords: "stores shops branches vendors",
    icon: StorefrontOutlinedIcon,
  },
  {
    label: "Roles",
    description: "Role definitions & permission assignments",
    path: "/systermuser/roles",
    keywords: "permissions access security admin",
    icon: AdminPanelSettingsOutlinedIcon,
  },
  {
    label: "Countries",
    description: "Global country records, currency & timezones",
    path: "/systermuser/locations/countries",
    keywords: "locations iso currency timezone",
    icon: PublicOutlinedIcon,
  },
  {
    label: "Cities",
    description: "Manage cities linked to countries",
    path: "/systermuser/locations/cities",
    keywords: "locations regions towns",
    icon: LocationCityOutlinedIcon,
  },
  {
    label: "Business Groups",
    description: "Multi-business groupings & shared hierarchy",
    path: "/systermuser/business-groups",
    keywords: "groups multi store organization",
    icon: BusinessOutlinedIcon,
  },
  {
    label: "DB Backups",
    description: "Database snapshots & backup downloads",
    path: "/systermuser/db-backups",
    keywords: "database sql restore snapshot export",
    icon: StorageOutlinedIcon,
  },
];

const AdminHeader = ({ handleLeftSidebar }) => {
  const navigation = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);
  const [readNotifIds, setReadNotifIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(READ_NOTIF_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const {
    data: notifStats,
    isLoading: isNotifLoading,
    refetch: refetchNotifs,
  } = useQuery({
    queryKey: ["systemuser", "header-notifications"],
    queryFn: async () => {
      const res = await getSystemDashboardStatsApi();
      return res?.data?.data || res?.data || {};
    },
    staleTime: 60 * 1000,
  });

  const notifications = useMemo(() => {
    const items = [];
    const businesses = Array.isArray(notifStats?.recent_businesses) ? notifStats.recent_businesses : [];
    const users = Array.isArray(notifStats?.recent_users) ? notifStats.recent_users : [];

    businesses.slice(0, 5).forEach((b) => {
      items.push({
        id: `biz-${b.id}`,
        title: `Store: ${b.name || "New Business"}`,
        subtitle: `${b.owner_name ? `Owner: ${b.owner_name}` : "Storefront registered"}${b.branch_name ? ` · ${b.branch_name}` : ""}`,
        path: "/systermuser/businesses",
        type: "business",
      });
    });

    users.slice(0, 5).forEach((u) => {
      items.push({
        id: `usr-${u.id}`,
        title: `${u.user_type_label || "User"}: ${u.name || "New User"}`,
        subtitle: u.email || "Registered account",
        path: "/systermuser/users",
        type: "user",
      });
    });

    return items;
  }, [notifStats]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifIds.includes(n.id)).length,
    [notifications, readNotifIds]
  );

  const persistReadIds = (ids) => {
    setReadNotifIds(ids);
    try {
      localStorage.setItem(READ_NOTIF_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleMarkAllRead = () => {
    const allIds = Array.from(new Set([...readNotifIds, ...notifications.map((n) => n.id)]));
    persistReadIds(allIds);
  };

  const handleNotifClick = (notif) => {
    if (!readNotifIds.includes(notif.id)) {
      persistReadIds([...readNotifIds, notif.id]);
    }
    setNotifAnchorEl(null);
    navigation(notif.path);
  };
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "dark" || saved === "light" ? saved : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage write errors
    }

    if (themeMode === "dark") {
      document.body.classList.add("admin-dark-mode");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.body.classList.remove("admin-dark-mode");
      document.documentElement.setAttribute("data-theme", "light");
    }

    return () => {
      document.body.classList.remove("admin-dark-mode");
    };
  }, [themeMode]);

  const isDark = themeMode === "dark";

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SYSTEM_SEARCH_ITEMS;
    return SYSTEM_SEARCH_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery, searchOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectSearchItem = (item) => {
    if (!item) return;
    setSearchOpen(false);
    setSearchQuery("");
    navigation(item.path);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSearchOpen(true);
      setActiveIndex((prev) => (filteredItems.length ? (prev + 1) % filteredItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSearchOpen(true);
      setActiveIndex((prev) =>
        filteredItems.length ? (prev - 1 + filteredItems.length) % filteredItems.length : 0
      );
    } else if (e.key === "Enter") {
      if (filteredItems.length > 0) {
        e.preventDefault();
        handleSelectSearchItem(filteredItems[activeIndex] || filteredItems[0]);
      }
    } else if (e.key === "Escape") {
      setSearchOpen(false);
      searchInputRef.current?.blur();
    }
  };

  return (
    <header
      className="admin-header"
      style={{
        height: "60px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        backgroundColor: isDark ? "#111827" : "#ffffff",
        borderBottom: isDark ? "1px solid #1e293b" : "1px solid #f1f5f9",
        boxShadow: isDark
          ? "0 2px 14px rgba(0, 0, 0, 0.28)"
          : "0 1px 4px rgba(0, 0, 0, 0.03)",
        gap: "16px",
        position: "sticky",
        top: 0,
        left: 0,
        right: 0,
        width: "100%",
        boxSizing: "border-box",
        zIndex: 1100,
        transition: "background-color 0.25s ease, border-color 0.25s ease",
      }}
    >
      {/* Left Side: Mobile Menu Trigger + Modern Pill Search Bar */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flex: 1 }}>
        <IconButton
          onClick={handleLeftSidebar}
          className="menu-mobile-btn"
          size="small"
          sx={{
            mr: 0.5,
            width: 38,
            height: 38,
            borderRadius: "10px",
            border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
            color: isDark ? "#f8fafc" : "#0f172a",
            bgcolor: isDark ? "#1e293b" : "#f8fafc",
            "&:hover": {
              bgcolor: isDark ? "#334155" : "#f1f5f9",
              borderColor: isDark ? "#475569" : "#cbd5e1",
            },
          }}
        >
          <MenuIcon sx={{ fontSize: "20px" }} />
        </IconButton>

        {/* Pill Search Bar + Quick Jump Dropdown */}
        <Box
          ref={searchContainerRef}
          sx={{
            position: "relative",
            display: { xs: "none", sm: "block" },
            width: { sm: "260px", md: "360px", lg: "420px" },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              bgcolor: isDark ? "#0f172a" : "#f8fafc",
              border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
              borderRadius: "9999px",
              px: 1.8,
              py: 0.5,
              width: "100%",
              transition: "all 0.2s ease",
              "&:focus-within": {
                bgcolor: isDark ? "#0b0f19" : "#ffffff",
                borderColor: "#2563eb",
                boxShadow: isDark
                  ? "0 0 0 3px rgba(37, 99, 235, 0.22)"
                  : "0 0 0 3px rgba(37, 99, 235, 0.10)",
              },
            }}
          >
            <SearchIcon sx={{ color: "#94a3b8", fontSize: "19px", mr: 1 }} />
            <InputBase
              inputRef={searchInputRef}
              placeholder="Search modules or jump..."
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              sx={{
                flex: 1,
                fontSize: "13px",
                fontWeight: 500,
                color: isDark ? "#f8fafc" : "#0f172a",
                fontFamily: "'Poppins', sans-serif",
                "& input::placeholder": {
                  color: "#94a3b8",
                  opacity: 1,
                },
              }}
            />

            {searchQuery ? (
              <IconButton
                size="small"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                sx={{
                  p: 0.35,
                  mr: 0.4,
                  color: "#94a3b8",
                  "&:hover": { color: isDark ? "#f8fafc" : "#0f172a" },
                }}
              >
                <CloseIcon sx={{ fontSize: "15px" }} />
              </IconButton>
            ) : (
              <Box
                onClick={() => {
                  setSearchOpen(true);
                  searchInputRef.current?.focus();
                }}
                sx={{
                  px: 0.8,
                  py: 0.15,
                  borderRadius: "6px",
                  bgcolor: isDark ? "#1e293b" : "#ffffff",
                  border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: isDark ? "#94a3b8" : "#64748b",
                  mr: 0.6,
                  lineHeight: 1.3,
                  userSelect: "none",
                  cursor: "pointer",
                }}
              >
                ⌘S
              </Box>
            )}

            {/* Quick Jump Toggle Icon */}
            <Tooltip title="Quick jump menu" arrow>
              <IconButton
                size="small"
                onClick={() => setSearchOpen((prev) => !prev)}
                sx={{
                  p: 0.4,
                  color: searchOpen ? "#2563eb" : isDark ? "#94a3b8" : "#64748b",
                  "&:hover": {
                    color: isDark ? "#f8fafc" : "#0f172a",
                    bgcolor: isDark ? "#334155" : "#e2e8f0",
                  },
                }}
              >
                <TuneIcon sx={{ fontSize: "17px" }} />
              </IconButton>
            </Tooltip>
          </Box>

          {searchOpen && (
            <Paper
              elevation={0}
              sx={{
                position: "absolute",
                top: "calc(100% + 8px)",
                left: 0,
                right: 0,
                borderRadius: "14px",
                border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
                bgcolor: isDark ? "#1e293b" : "#ffffff",
                boxShadow: "0 16px 40px rgba(15, 23, 42, 0.14), 0 4px 12px rgba(15, 23, 42, 0.06)",
                overflow: "hidden",
                zIndex: 1400,
                p: 0.75,
                maxHeight: 340,
                overflowY: "auto",
              }}
            >
              {filteredItems.length === 0 ? (
                <Box sx={{ py: 2.5, px: 2, textAlign: "center" }}>
                  <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: isDark ? "#cbd5e1" : "#64748b" }}>
                    No matching modules for &ldquo;{searchQuery}&rdquo;
                  </Typography>
                </Box>
              ) : (
                filteredItems.map((item, idx) => {
                  const IconComp = item.icon;
                  const isActive = idx === activeIndex;
                  const isCurrent = location.pathname === item.path;
                  return (
                    <Box
                      key={item.path}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectSearchItem(item)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.25,
                        px: 1.25,
                        py: 0.9,
                        borderRadius: "10px",
                        cursor: "pointer",
                        bgcolor: isActive
                          ? isDark
                            ? "rgba(37, 99, 235, 0.22)"
                            : "#eff6ff"
                          : "transparent",
                        transition: "background-color 0.12s ease",
                      }}
                    >
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "8px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: isActive || isCurrent ? "#2563eb" : isDark ? "#0f172a" : "#f1f5f9",
                          color: isActive || isCurrent ? "#ffffff" : isDark ? "#94a3b8" : "#475569",
                          flexShrink: 0,
                        }}
                      >
                        <IconComp sx={{ fontSize: "17px" }} />
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Typography
                            sx={{
                              fontSize: "13px",
                              fontWeight: 600,
                              color: isDark ? "#f8fafc" : "#0f172a",
                              lineHeight: 1.2,
                            }}
                          >
                            {item.label}
                          </Typography>
                          {isCurrent && (
                            <Typography
                              component="span"
                              sx={{
                                fontSize: "10px",
                                fontWeight: 700,
                                px: 0.75,
                                py: 0.1,
                                borderRadius: "6px",
                                bgcolor: isDark ? "#0f172a" : "#dbeafe",
                                color: isDark ? "#60a5fa" : "#1d4ed8",
                              }}
                            >
                              Current
                            </Typography>
                          )}
                        </Box>
                        <Typography
                          sx={{
                            fontSize: "11px",
                            color: isDark ? "#94a3b8" : "#64748b",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {item.description}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })
              )}
            </Paper>
          )}
        </Box>
      </Box>

      {/* Right Side: Action Buttons + Theme Toggle + Notifications */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
        {/* Browse Web Button */}
        <Button
          component="a"
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          size="small"
          startIcon={<TravelExploreIcon sx={{ fontSize: "18px !important" }} />}
          sx={{
            px: 2.2,
            py: 0.8,
            textTransform: "none",
            fontSize: "13px",
            fontWeight: 600,
            borderRadius: "9999px",
            bgcolor: isDark ? "#2563eb" : "#0f172a",
            color: "#ffffff",
            boxShadow: isDark
              ? "0 4px 12px rgba(37, 99, 235, 0.30)"
              : "0 4px 12px rgba(15, 23, 42, 0.18)",
            transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            "&:hover": {
              bgcolor: isDark ? "#1d4ed8" : "#1e293b",
              boxShadow: isDark
                ? "0 6px 16px rgba(37, 99, 235, 0.40)"
                : "0 6px 16px rgba(15, 23, 42, 0.26)",
              transform: "translateY(-1px)",
            },
            "&:active": {
              transform: "translateY(0)",
            },
          }}
        >
          Browse Web
        </Button>

        

        {/* Divider */}
        <Box
          sx={{
            display: { xs: "none", md: "block" },
            width: "1px",
            height: "24px",
            bgcolor: isDark ? "#334155" : "#e2e8f0",
            mx: 0.5,
          }}
        />

        {/* Light / Dark Mode Pill Toggle */}
        <Tooltip
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          arrow
        >
          <Box
            onClick={() => setThemeMode(isDark ? "light" : "dark")}
            role="button"
            aria-label="Toggle theme mode"
            sx={{
              display: "flex",
              alignItems: "center",
              bgcolor: isDark ? "#0f172a" : "#f1f5f9",
              border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
              borderRadius: "9999px",
              p: 0.35,
              cursor: "pointer",
              userSelect: "none",
              transition: "all 0.2s ease",
            }}
          >
            <Box
              onClick={(e) => {
                e.stopPropagation();
                setThemeMode("light");
              }}
              sx={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: !isDark ? "#0f172a" : "transparent",
                color: !isDark ? "#ffffff" : "#64748b",
                transition: "all 0.2s ease",
                "&:hover": {
                  color: !isDark ? "#ffffff" : "#cbd5e1",
                },
              }}
            >
              <LightModeOutlinedIcon sx={{ fontSize: "15px" }} />
            </Box>
            <Box
              onClick={(e) => {
                e.stopPropagation();
                setThemeMode("dark");
              }}
              sx={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: isDark ? "#2563eb" : "transparent",
                color: isDark ? "#ffffff" : "#64748b",
                boxShadow: isDark
                  ? "0 2px 8px rgba(37, 99, 235, 0.40)"
                  : "none",
                transition: "all 0.2s ease",
                "&:hover": {
                  color: isDark ? "#ffffff" : "#0f172a",
                },
              }}
            >
              <DarkModeOutlinedIcon sx={{ fontSize: "15px" }} />
            </Box>
          </Box>
        </Tooltip>

        {/* Notification Bell with Unread Badge & Popover */}
        <Box sx={{ position: "relative" }}>
          <Tooltip title="Notifications" arrow>
            <IconButton
              size="small"
              onClick={(e) => setNotifAnchorEl(e.currentTarget)}
              sx={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                bgcolor: notifAnchorEl
                  ? isDark
                    ? "#334155"
                    : "#eff6ff"
                  : isDark
                    ? "#1e293b"
                    : "#f8fafc",
                border: notifAnchorEl
                  ? "1px solid #2563eb"
                  : isDark
                    ? "1px solid #334155"
                    : "1px solid #e2e8f0",
                color: notifAnchorEl ? "#2563eb" : isDark ? "#cbd5e1" : "#334155",
                transition: "all 0.2s ease",
                "&:hover": {
                  bgcolor: isDark ? "#334155" : "#f1f5f9",
                  color: isDark ? "#ffffff" : "#0f172a",
                  borderColor: isDark ? "#475569" : "#cbd5e1",
                },
              }}
            >
              <NotificationsNoneOutlinedIcon sx={{ fontSize: "20px" }} />
            </IconButton>
          </Tooltip>
          {unreadCount > 0 && (
            <Box
              sx={{
                position: "absolute",
                top: 6,
                right: 7,
                width: 9,
                height: 9,
                borderRadius: "50%",
                bgcolor: "#f97316",
                border: isDark ? "1.5px solid #111827" : "1.5px solid #ffffff",
                pointerEvents: "none",
              }}
            />
          )}

          <Popover
            open={Boolean(notifAnchorEl)}
            anchorEl={notifAnchorEl}
            onClose={() => setNotifAnchorEl(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            PaperProps={{
              sx: {
                mt: "10px",
                width: { xs: "310px", sm: "365px" },
                borderRadius: "14px",
                border: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
                bgcolor: isDark ? "#1e293b" : "#ffffff",
                boxShadow: "0 18px 45px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06)",
                overflow: "hidden",
              },
            }}
          >
            {/* Header */}
            <Box
              sx={{
                px: 2,
                py: 1.4,
                borderBottom: isDark ? "1px solid #334155" : "1px solid #f1f5f9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography sx={{ fontSize: "14px", fontWeight: 700, color: isDark ? "#f8fafc" : "#0f172a" }}>
                  Notifications
                </Typography>
                {unreadCount > 0 && (
                  <Chip
                    label={`${unreadCount} new`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: "10.5px",
                      fontWeight: 700,
                      bgcolor: "#eff6ff",
                      color: "#2563eb",
                    }}
                  />
                )}
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                {unreadCount > 0 && (
                  <Tooltip title="Mark all as read" arrow>
                    <IconButton
                      size="small"
                      onClick={handleMarkAllRead}
                      sx={{ color: isDark ? "#94a3b8" : "#64748b", "&:hover": { color: "#2563eb" } }}
                    >
                      <DoneAllIcon sx={{ fontSize: "17px" }} />
                    </IconButton>
                  </Tooltip>
                )}
                <Tooltip title="Refresh" arrow>
                  <IconButton
                    size="small"
                    onClick={() => refetchNotifs()}
                    sx={{ color: isDark ? "#94a3b8" : "#64748b", "&:hover": { color: "#2563eb" } }}
                  >
                    <RefreshIcon sx={{ fontSize: "17px" }} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>

            {/* Body */}
            <Box sx={{ maxHeight: 340, overflowY: "auto", p: 0.75 }}>
              {isNotifLoading ? (
                <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
                  <CircularProgress size={22} sx={{ color: "#2563eb" }} />
                </Box>
              ) : notifications.length === 0 ? (
                <Box sx={{ py: 4, px: 2, textAlign: "center" }}>
                  <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: isDark ? "#94a3b8" : "#64748b" }}>
                    No recent activity notifications.
                  </Typography>
                </Box>
              ) : (
                notifications.map((n) => {
                  const isUnread = !readNotifIds.includes(n.id);
                  const isBiz = n.type === "business";
                  return (
                    <Box
                      key={n.id}
                      onClick={() => handleNotifClick(n)}
                      sx={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 1.25,
                        px: 1.25,
                        py: 1,
                        borderRadius: "10px",
                        cursor: "pointer",
                        bgcolor: isUnread
                          ? isDark
                            ? "rgba(37, 99, 235, 0.14)"
                            : "#f8fafc"
                          : "transparent",
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255,255,255,0.06)" : "#eff6ff",
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: "9px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: isDark
                            ? isBiz
                              ? "rgba(37, 99, 235, 0.16)"
                              : "rgba(16, 185, 129, 0.16)"
                            : isBiz
                              ? "#eff6ff"
                              : "#ecfdf5",
                          color: isDark
                            ? isBiz
                              ? "#60a5fa"
                              : "#4ade80"
                            : isBiz
                              ? "#2563eb"
                              : "#059669",
                          border: isDark
                            ? isBiz
                              ? "1px solid rgba(59, 130, 246, 0.28)"
                              : "1px solid rgba(34, 197, 94, 0.28)"
                            : "none",
                          flexShrink: 0,
                          mt: 0.2,
                        }}
                      >
                        {isBiz ? (
                          <StorefrontOutlinedIcon sx={{ fontSize: "17px" }} />
                        ) : (
                          <PeopleOutlineIcon sx={{ fontSize: "17px" }} />
                        )}
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontSize: "12.5px",
                            fontWeight: isUnread ? 700 : 500,
                            color: isDark ? "#f8fafc" : "#0f172a",
                            lineHeight: 1.25,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {n.title}
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: "11px",
                            color: isDark ? "#94a3b8" : "#64748b",
                            mt: 0.25,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {n.subtitle}
                        </Typography>
                      </Box>
                      {isUnread && (
                        <Box
                          sx={{
                            width: 7,
                            height: 7,
                            borderRadius: "50%",
                            bgcolor: "#2563eb",
                            mt: 0.9,
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </Box>
                  );
                })
              )}
            </Box>

            {/* Footer */}
            <Box
              sx={{
                px: 1.5,
                py: 1,
                borderTop: isDark ? "1px solid #334155" : "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                gap: 1,
                bgcolor: isDark ? "#0f172a" : "#f8fafc",
              }}
            >
              <Button
                size="small"
                onClick={() => {
                  setNotifAnchorEl(null);
                  navigation("/systermuser/businesses");
                }}
                sx={{ textTransform: "none", fontSize: "11.5px", fontWeight: 600, color: "#2563eb" }}
              >
                View Businesses
              </Button>
              <Button
                size="small"
                onClick={() => {
                  setNotifAnchorEl(null);
                  navigation("/systermuser/users");
                }}
                sx={{ textTransform: "none", fontSize: "11.5px", fontWeight: 600, color: "#2563eb" }}
              >
                View Users
              </Button>
            </Box>
          </Popover>
        </Box>
      </Box>
    </header>
  );
};

export default AdminHeader;
