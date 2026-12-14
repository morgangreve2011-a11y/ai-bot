import "./globals.css";

export const metadata = {
  title: "Orbit AI — Your AI workspace",
  description: "A focused AI workspace powered by Google Gemini."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
