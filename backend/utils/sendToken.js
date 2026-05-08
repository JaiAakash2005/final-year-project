export function sendToken(token, res) {
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax", // 👈 REQUIRED
    secure: false, // localhost only
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// res.cookie("token", token, {
//   httpOnly: true,
//   sameSite: "lax",   // ✅ OK now
//   secure: false,     // ✅ OK
//   path: "/",
// });
