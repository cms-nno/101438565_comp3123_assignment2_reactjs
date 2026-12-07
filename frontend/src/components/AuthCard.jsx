import { Box, Paper, Typography } from "@mui/material";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";

// Centered card used by the login and signup pages.
const AuthCard = ({ title, subtitle, children }) => (
  <Box
    sx={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      p: 2,
      background: "linear-gradient(135deg, #1e4fa3 0%, #0f766e 100%)",
    }}
  >
    <Paper elevation={6} sx={{ p: { xs: 3, sm: 5 }, width: "100%", maxWidth: 420 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3, color: "primary.main" }}>
        <BadgeOutlinedIcon />
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Employee Manager
        </Typography>
      </Box>
      <Typography variant="h5" gutterBottom>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {subtitle}
        </Typography>
      )}
      {children}
    </Paper>
  </Box>
);

export default AuthCard;
