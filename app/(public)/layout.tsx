import { WebAnalytics } from "@/components/seo/web-analytics"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { ThemeProvider } from "@/components/theme/theme-provider"

export default function PublicLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  // Always light, without a theme switch (SPEC 40). Visit analytics only
  // here, on the public pages (SPEC 60)
  return (
    <ThemeProvider forcedTheme="light">
      <div
        data-surface="site"
        className="flex min-h-svh flex-col"
      >
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </div>
      <WebAnalytics />
    </ThemeProvider>
  )
}
