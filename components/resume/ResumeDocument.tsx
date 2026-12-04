import "server-only";

import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { ResumeContent } from "@/lib/resume-generation";
import { RESUME_PDF_COLORS, RESUME_PDF_FONT, RESUME_PDF_SIZES } from "@/lib/resume-pdf-tokens";

// Single-page resume layout for @react-pdf/renderer (Feature 08). Server-only:
// rendered with renderToBuffer() in app/api/resume/generate. Styles stick to the
// property whitelist in context/library-docs.md. Empty sections are left out.

// Wrap whole words only — default hyphenation splits names like "TypeScript" mid-word
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    padding: RESUME_PDF_SIZES.pagePadding,
    fontFamily: RESUME_PDF_FONT,
    fontSize: RESUME_PDF_SIZES.body,
    color: RESUME_PDF_COLORS.textDark,
    lineHeight: 1.4,
  },
  name: {
    fontSize: RESUME_PDF_SIZES.name,
    fontWeight: "bold",
    color: RESUME_PDF_COLORS.textPrimary,
    lineHeight: 1.2,
  },
  headline: {
    marginTop: 2,
    fontSize: RESUME_PDF_SIZES.headline,
    color: RESUME_PDF_COLORS.accent,
  },
  meta: {
    marginTop: 4,
    fontSize: RESUME_PDF_SIZES.meta,
    color: RESUME_PDF_COLORS.textSecondary,
  },
  link: {
    color: RESUME_PDF_COLORS.textSecondary,
  },
  section: {
    marginTop: RESUME_PDF_SIZES.sectionGap,
  },
  sectionTitle: {
    marginBottom: 4,
    fontSize: RESUME_PDF_SIZES.sectionTitle,
    fontWeight: "bold",
    color: RESUME_PDF_COLORS.accent,
  },
  item: {
    marginBottom: RESUME_PDF_SIZES.itemGap,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  itemTitle: {
    width: "75%",
    fontWeight: "bold",
    color: RESUME_PDF_COLORS.textPrimary,
  },
  itemDates: {
    width: "25%",
    textAlign: "right",
    fontSize: RESUME_PDF_SIZES.meta,
    color: RESUME_PDF_COLORS.textSecondary,
  },
  bullet: {
    flexDirection: "row",
    marginTop: 2,
  },
  bulletMark: {
    width: 10,
    color: RESUME_PDF_COLORS.accent,
  },
  bulletText: {
    width: "97%",
  },
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

function linkHref(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

export function ResumeDocument({ content }: { content: ResumeContent }) {
  return (
    <Document title={`${content.fullName} — Resume`} author={content.fullName} language="en">
      <Page size="A4" style={styles.page}>
        <View>
          <Text style={styles.name}>{content.fullName}</Text>
          {content.headline && <Text style={styles.headline}>{content.headline}</Text>}
          <Text style={styles.meta}>{content.contact.join("  ·  ")}</Text>
          {content.links.length > 0 && (
            <Text style={styles.meta}>
              {content.links.map((link, index) => (
                <Text key={link}>
                  {index > 0 && "  ·  "}
                  <Link src={linkHref(link)} style={styles.link}>
                    {link.replace(/^https?:\/\/(www\.)?/i, "")}
                  </Link>
                </Text>
              ))}
            </Text>
          )}
        </View>

        {content.summary && (
          <Section title="Summary">
            <Text>{content.summary}</Text>
          </Section>
        )}

        {content.experience.length > 0 && (
          <Section title="Experience">
            {content.experience.map((role, index) => (
              <View key={index} style={styles.item}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>
                    {[role.title, role.company].filter(Boolean).join(" · ")}
                  </Text>
                  <Text style={styles.itemDates}>{role.dates}</Text>
                </View>
                {role.bullets.map((bullet, bulletIndex) => (
                  <View key={bulletIndex} style={styles.bullet}>
                    <Text style={styles.bulletMark}>•</Text>
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ))}
          </Section>
        )}

        {content.education && (
          <Section title="Education">
            <View style={styles.itemHeader}>
              <Text style={styles.itemTitle}>
                {[content.education.degree, content.education.institution]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              <Text style={styles.itemDates}>{content.education.year ?? ""}</Text>
            </View>
          </Section>
        )}

        {content.skills.length > 0 && (
          <Section title="Skills">
            <Text>{content.skills.join(", ")}</Text>
          </Section>
        )}
      </Page>
    </Document>
  );
}
