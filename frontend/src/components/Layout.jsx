import { Link as RouterLink, Outlet } from "react-router-dom";
import { AppBar, Box, Button, Container, Toolbar, Typography } from "@mui/material";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LogoutIcon from "@mui/icons-material/Logout";

import { useAuth } from "../context/AuthContext";

// Shell for every logged-in page: top bar + page content.
const Layout = () => {
  const { user, logout } = useAuth();

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppBar position="sticky" color="primary">
        <Toolbar>
          <BadgeOutlinedIcon sx={{ mr: 1.5 }} />
          <Typography
            variant="h6"
            component={RouterLink}
            to="/employees"
            sx={{ flexGrow: 1, color: "inherit", textDecoration: "none", fontWeight: 700 }}
          >
            Employee Manager
          </Typography>

          {user?.username && (
            <Typography variant="body2" sx={{ mr: 2, display: { xs: "none", sm: "block" } }}>
              Signed in as <strong>{user.username}</strong>
            </Typography>
          )}

          <Button color="inherit" startIcon={<LogoutIcon />} onClick={() => logout()}>
            Log out
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }}>
        <Outlet />
      </Container>
    </Box>
  );
};

export default Layout;
