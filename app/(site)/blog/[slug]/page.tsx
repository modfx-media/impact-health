import type { Metadata } from "next";
import { CMSRoute } from "@/components/cms/CMSRoute";
import { RenderRoutedContent } from "@/components/cms/RenderRoutedContent";
import {
  cmsBlogJsonLd,
  cmsBlogMetadata,
  cmsBlogSeoFields,
  resolveCmsBlogSeo,
  withListedCanonical,
} from "@/lib/cms/blog-seo";
import { cmsMetadata } from "@/lib/cms/metadata";
import { JsonLd } from "@/components/page/JsonLd";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { connection } from "next/server";
import { blogPosts, formatBlogDate, REMOVED_BLOG_SLUGS } from "@/lib/blog-posts";
import { isDatabaseTimeout, isLivePost } from "@/lib/cms/live-post";
import { findLivePostBySlug, findLivePostSlugs } from "@/lib/cms/query-live-posts";
import type { RoutedDoc } from "@/lib/cms/query";
import { blogPostSchemas } from "@/lib/blog-schema";
import { getPublishedBlogPost, getPublishedBlogPosts, getPublishedBlogSlugs } from "@/lib/ranked/posts";
import { rankedPostSchema } from "@/lib/ranked/schema";
import { PageLayout } from "@/components/page/PageLayout";
import { ServicesOverview } from "@/components/home/ServicesOverview";
import { rankedArticleNodes } from "@/components/blog/RankedArticleBody";
import { PeptidesForMuscleBuildingContent } from "@/components/blog/content/peptides-for-muscle-building";
import { HowToImproveProstateHealthContent } from "@/components/blog/content/how-to-improve-prostate-health";
import { HealthyBloodGlucoseLevelsContent } from "@/components/blog/content/healthy-blood-glucose-levels";
import { HormoneTherapyForMenopauseContent } from "@/components/blog/content/hormone-therapy-for-menopause";
import { UmbilicalCordStemCellInjectionsContent } from "@/components/blog/content/umbilical-cord-stem-cell-injections";
import { HiddenDangersOfAmazonSupplementsContent } from "@/components/blog/content/hidden-dangers-of-amazon-supplements";
import { HrtMythsContent } from "@/components/blog/content/hrt-myths";
import { InnovationsInNeuropathyTreatmentsContent } from "@/components/blog/content/innovations-in-neuropathy-treatments";
import { MealPlanningMadeEasyContent } from "@/components/blog/content/meal-planning-made-easy";
import { ExploringTheFundamentalsOfAHealthyDietContent } from "@/components/blog/content/exploring-the-fundamentals-of-a-healthy-diet";
import { UnveilingTheWondersOfLaserTherapyAtImpactHealthWellnessContent } from "@/components/blog/content/unveiling-the-wonders-of-laser-therapy-at-impact-health-wellness";
import { TheHarmonyWithinAGuideToAchievingMindBodyBalanceContent } from "@/components/blog/content/the-harmony-within-a-guide-to-achieving-mind-body-balance";
import { UnderstandingTheRoleOfSocialConnectionsContent } from "@/components/blog/content/understanding-the-role-of-social-connections";
import { TheBasicsOfMindfulEatingContent } from "@/components/blog/content/the-basics-of-mindful-eating";
import { StrengthTrainingByAgeContent } from "@/components/blog/content/strength-training-by-age";
import { DiscoverTheTransformativePowerOfIvVitaminTherapyContent } from "@/components/blog/content/discover-the-transformative-power-of-iv-vitamin-therapy";
import { NeuropathyTreatmentInWestervilleLifestyleHabitsThatAffectResultsContent } from "@/components/blog/content/neuropathy-treatment-in-westerville-lifestyle-habits-that-affect-results";
import { BackPainInWestervilleRedFlagsThatWarrantSeeingASpineSpecialistContent } from "@/components/blog/content/back-pain-in-westerville-red-flags-that-warrant-seeing-a-spine-specialist";
import { NeuropathyTreatmentTimelineInWestervilleMilestonesAndProgressTrackingContent } from "@/components/blog/content/neuropathy-treatment-timeline-in-westerville-milestones-and-progress-tracking";
import { RecognizingWhenMigraineTreatmentInWestervilleNeedsAnUpgradeContent } from "@/components/blog/content/recognizing-when-migraine-treatment-in-westerville-needs-an-upgrade";
import { UnderstandingSpinalDecompressionForChronicBackPainReliefContent } from "@/components/blog/content/understanding-spinal-decompression-for-chronic-back-pain-relief";
import { ChronicPainInWestervilleNeuropathyVsArthritisVsSciaticaTreatmentsContent } from "@/components/blog/content/chronic-pain-in-westerville-neuropathy-vs-arthritis-vs-sciatica-treatments";
import { EarlyArthritisCluesYourSummerActivityIsMaskingContent } from "@/components/blog/content/early-arthritis-clues-your-summer-activity-is-masking";
import { SummerArthritisFlareUpsAndWhenRegenerativeMedicineHelpsContent } from "@/components/blog/content/summer-arthritis-flare-ups-and-when-regenerative-medicine-helps";
import { SummerMigraineFlareUpsAndWhenToSeekTreatmentInWestervilleContent } from "@/components/blog/content/summer-migraine-flare-ups-and-when-to-seek-treatment-in-westerville";
import { SummerActivityMistakesThatWorsenSciaticaPainContent } from "@/components/blog/content/summer-activity-mistakes-that-worsen-sciatica-pain";
import { ChronicBackPainWhenAWestervilleChiropractorIsTheNextStepContent } from "@/components/blog/content/chronic-back-pain-when-a-westerville-chiropractor-is-the-next-step";
import { HipPainInWestervilleCausesByLocationGroinVsOuterHipVsButtockContent } from "@/components/blog/content/hip-pain-in-westerville-causes-by-location-groin-vs-outer-hip-vs-buttock";
import { HiddenSignsYourKneePainNeedsTargetedTreatmentContent } from "@/components/blog/content/hidden-signs-your-knee-pain-needs-targeted-treatment";
import { SummerSportsComebackRegenerativeMedicineForFasterHealingContent } from "@/components/blog/content/summer-sports-comeback-regenerative-medicine-for-faster-healing";
import { PreventNeckPainWhileTravelingPackingPillowSupportPostureAndCareContent } from "@/components/blog/content/prevent-neck-pain-while-traveling-packing-pillow-support-posture-and-care";
import { ShouldYouSeeAChiropractorFirstForChronicNeckPainContent } from "@/components/blog/content/should-you-see-a-chiropractor-first-for-chronic-neck-pain";
import { ComparingRegenerativeMedicineAndSurgeryForJointPainReliefContent } from "@/components/blog/content/comparing-regenerative-medicine-and-surgery-for-joint-pain-relief";
import { ManagingSummerSportsInjuriesWithPhysicalTherapyInWestervilleContent } from "@/components/blog/content/managing-summer-sports-injuries-with-physical-therapy-in-westerville";
import { JointPainReliefOptionsInWestervilleBeyondMedicationContent } from "@/components/blog/content/joint-pain-relief-options-in-westerville-beyond-medication";
import { WhyYourSpringJointPainNeedsArthritisTreatmentSupportContent } from "@/components/blog/content/why-your-spring-joint-pain-needs-arthritis-treatment-support";
import { UnderstandingNeuropathyTreatmentOptionsInWestervilleContent } from "@/components/blog/content/understanding-neuropathy-treatment-options-in-westerville";
import { IsShockwaveTherapyTheMissingStepInYourSportsInjuryRecoveryContent } from "@/components/blog/content/is-shockwave-therapy-the-missing-step-in-your-sports-injury-recovery";
import { WhenPersistentHipPainDemandsSpecialistTreatmentContent } from "@/components/blog/content/when-persistent-hip-pain-demands-specialist-treatment";
import { LaserTherapyOptionsForJointPainInWestervilleContent } from "@/components/blog/content/laser-therapy-options-for-joint-pain-in-westerville";
import { KneePainCareOptionsPtInjectionsOrSurgeryContent } from "@/components/blog/content/knee-pain-care-options-pt-injections-or-surgery";
import { RegenerativeMedicineForChronicPainInWestervilleContent } from "@/components/blog/content/regenerative-medicine-for-chronic-pain-in-westerville";

export const revalidate = 300;
export const dynamicParams = true;

const contentBySlug: Record<string, ReactNode[]> = {
  "peptides-for-muscle-building": PeptidesForMuscleBuildingContent,
  "how-to-improve-prostate-health": HowToImproveProstateHealthContent,
  "healthy-blood-glucose-levels": HealthyBloodGlucoseLevelsContent,
  "hormone-therapy-for-menopause": HormoneTherapyForMenopauseContent,
  "umbilical-cord-stem-cell-injections": UmbilicalCordStemCellInjectionsContent,
  "hidden-dangers-of-amazon-supplements": HiddenDangersOfAmazonSupplementsContent,
  "hrt-myths": HrtMythsContent,
  "innovations-in-neuropathy-treatments": InnovationsInNeuropathyTreatmentsContent,
  "meal-planning-made-easy": MealPlanningMadeEasyContent,
  "exploring-the-fundamentals-of-a-healthy-diet": ExploringTheFundamentalsOfAHealthyDietContent,
  "unveiling-the-wonders-of-laser-therapy-at-impact-health-wellness": UnveilingTheWondersOfLaserTherapyAtImpactHealthWellnessContent,
  "the-harmony-within-a-guide-to-achieving-mind-body-balance": TheHarmonyWithinAGuideToAchievingMindBodyBalanceContent,
  "understanding-the-role-of-social-connections": UnderstandingTheRoleOfSocialConnectionsContent,
  "the-basics-of-mindful-eating": TheBasicsOfMindfulEatingContent,
  "strength-training-by-age": StrengthTrainingByAgeContent,
  "discover-the-transformative-power-of-iv-vitamin-therapy": DiscoverTheTransformativePowerOfIvVitaminTherapyContent,
  "neuropathy-treatment-in-westerville-lifestyle-habits-that-affect-results": NeuropathyTreatmentInWestervilleLifestyleHabitsThatAffectResultsContent,
  "back-pain-in-westerville-red-flags-that-warrant-seeing-a-spine-specialist": BackPainInWestervilleRedFlagsThatWarrantSeeingASpineSpecialistContent,
  "neuropathy-treatment-timeline-in-westerville-milestones-and-progress-tracking": NeuropathyTreatmentTimelineInWestervilleMilestonesAndProgressTrackingContent,
  "recognizing-when-migraine-treatment-in-westerville-needs-an-upgrade": RecognizingWhenMigraineTreatmentInWestervilleNeedsAnUpgradeContent,
  "understanding-spinal-decompression-for-chronic-back-pain-relief": UnderstandingSpinalDecompressionForChronicBackPainReliefContent,
  "chronic-pain-in-westerville-neuropathy-vs-arthritis-vs-sciatica-treatments": ChronicPainInWestervilleNeuropathyVsArthritisVsSciaticaTreatmentsContent,
  "early-arthritis-clues-your-summer-activity-is-masking": EarlyArthritisCluesYourSummerActivityIsMaskingContent,
  "summer-arthritis-flare-ups-and-when-regenerative-medicine-helps": SummerArthritisFlareUpsAndWhenRegenerativeMedicineHelpsContent,
  "summer-migraine-flare-ups-and-when-to-seek-treatment-in-westerville": SummerMigraineFlareUpsAndWhenToSeekTreatmentInWestervilleContent,
  "summer-activity-mistakes-that-worsen-sciatica-pain": SummerActivityMistakesThatWorsenSciaticaPainContent,
  "chronic-back-pain-when-a-westerville-chiropractor-is-the-next-step": ChronicBackPainWhenAWestervilleChiropractorIsTheNextStepContent,
  "hip-pain-in-westerville-causes-by-location-groin-vs-outer-hip-vs-buttock": HipPainInWestervilleCausesByLocationGroinVsOuterHipVsButtockContent,
  "hidden-signs-your-knee-pain-needs-targeted-treatment": HiddenSignsYourKneePainNeedsTargetedTreatmentContent,
  "summer-sports-comeback-regenerative-medicine-for-faster-healing": SummerSportsComebackRegenerativeMedicineForFasterHealingContent,
  "prevent-neck-pain-while-traveling-packing-pillow-support-posture-and-care": PreventNeckPainWhileTravelingPackingPillowSupportPostureAndCareContent,
  "should-you-see-a-chiropractor-first-for-chronic-neck-pain": ShouldYouSeeAChiropractorFirstForChronicNeckPainContent,
  "comparing-regenerative-medicine-and-surgery-for-joint-pain-relief": ComparingRegenerativeMedicineAndSurgeryForJointPainReliefContent,
  "managing-summer-sports-injuries-with-physical-therapy-in-westerville": ManagingSummerSportsInjuriesWithPhysicalTherapyInWestervilleContent,
  "joint-pain-relief-options-in-westerville-beyond-medication": JointPainReliefOptionsInWestervilleBeyondMedicationContent,
  "why-your-spring-joint-pain-needs-arthritis-treatment-support": WhyYourSpringJointPainNeedsArthritisTreatmentSupportContent,
  "understanding-neuropathy-treatment-options-in-westerville": UnderstandingNeuropathyTreatmentOptionsInWestervilleContent,
  "is-shockwave-therapy-the-missing-step-in-your-sports-injury-recovery": IsShockwaveTherapyTheMissingStepInYourSportsInjuryRecoveryContent,
  "when-persistent-hip-pain-demands-specialist-treatment": WhenPersistentHipPainDemandsSpecialistTreatmentContent,
  "laser-therapy-options-for-joint-pain-in-westerville": LaserTherapyOptionsForJointPainInWestervilleContent,
  "knee-pain-care-options-pt-injections-or-surgery": KneePainCareOptionsPtInjectionsOrSurgeryContent,
  "regenerative-medicine-for-chronic-pain-in-westerville": RegenerativeMedicineForChronicPainInWestervilleContent,
};

export async function generateStaticParams() {
  const fallback = blogPosts
    .filter((post) => !REMOVED_BLOG_SLUGS.has(post.slug))
    .map((post) => ({ slug: post.slug }));
  try {
    const [ranked, cms] = await Promise.all([
      getPublishedBlogSlugs().catch((error) => {
        console.error("[blog] static params", error);
        return fallback.map((entry) => entry.slug);
      }),
      findLivePostSlugs(),
    ]);
    if (!cms.ok) {
      console.error("[cms] static params", cms.error);
      if (!isDatabaseTimeout(cms.error)) throw cms.error;
    }
    const slugs = new Set<string>([...ranked, ...(cms.ok ? cms.slugs : [])]);
    for (const slug of REMOVED_BLOG_SLUGS) slugs.delete(slug);
    return [...slugs].map((slug) => ({ slug }));
  } catch (error) {
    if (isDatabaseTimeout(error)) {
      console.error("[blog] static params timed out", error);
      return fallback;
    }
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const local = blogPosts.find((p) => p.slug === slug);
  const post = await getPublishedBlogPost(slug);
  let fallback: Metadata = {};
  if (local) {
    fallback = {
      title: local.title,
      description: local.description,
      alternates: { canonical: `/blog/${local.slug}/` },
      openGraph: {
        title: local.title,
        description: local.description,
        type: "article",
        publishedTime: post?.publishDate ?? local.date,
        modifiedTime: local.dateModified,
        images: [{ url: post?.coverImage ?? local.image }],
      },
    };
  } else if (post) {
    fallback = {
      title: post.title,
      description: post.metaDescription,
      alternates: { canonical: `/blog/${post.slug}/` },
      openGraph: {
        title: post.title,
        description: post.metaDescription,
        type: "article",
        publishedTime: post.publishDate,
        images: [{ url: post.coverImage }],
      },
    };
  } else {
    const { isEnabled } = await draftMode();
    const loaded = await findLivePostBySlug(slug, isEnabled);
    if (loaded.ok && loaded.doc) {
      const listed = await getPublishedBlogPosts().catch(() => []);
      const seo = resolveCmsBlogSeo(cmsBlogSeoFields(loaded.doc), listed);
      const metadata = await cmsMetadata(`/blog/${slug}`, cmsBlogMetadata(seo));
      return seo.duplicateOf ? withListedCanonical(metadata, seo.canonicalPath) : metadata;
    }
  }
  return cmsMetadata(`/blog/${slug}`, fallback);
}

async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const local = blogPosts.find((p) => p.slug === slug);
  const compiled = contentBySlug[slug];
  const published = await getPublishedBlogPost(slug);

  if (local && compiled) {
    const schema = blogPostSchemas[slug];
    const date = published?.publishDate ?? local.date;
    const cover = local.image;
    const coverAlt = local.imageAlt;
    return (
      <PageLayout
        title={local.h1 ?? local.title}
        eyebrow="Blog"
        intro={local.description}
        image={{ src: cover, alt: coverAlt }}
        breadcrumbs={[{ label: "Blog", href: "/blog/" }, { label: local.title }]}
        schema={schema}
        afterContent={<ServicesOverview />}
      >
        <p className="!mt-0 text-sm font-semibold tracking-wide text-brand-teal uppercase">
          {formatBlogDate(date)} &middot; Impact Health &amp; Wellness Team
        </p>
        {compiled}
      </PageLayout>
    );
  }

  if (published && published.sections.length > 0) {
    const post = published;
    return (
      <PageLayout
        title={post.h1}
        eyebrow="Blog"
        intro={post.intro}
        image={{ src: post.coverImage, alt: post.coverAlt }}
        breadcrumbs={[{ label: "Blog", href: "/blog/" }, { label: post.title }]}
        schema={rankedPostSchema(post)}
        afterContent={<ServicesOverview />}
      >
        <p className="!mt-0 text-sm font-semibold tracking-wide text-brand-teal uppercase">
          {formatBlogDate(post.publishDate)} &middot; Impact Health &amp; Wellness Team
        </p>
        {rankedArticleNodes(post)}
      </PageLayout>
    );
  }

  const cmsPost = await loadLiveCmsPost(slug);
  const listed = await getPublishedBlogPosts().catch(() => []);
  const seo = resolveCmsBlogSeo(cmsBlogSeoFields(cmsPost), listed);
  return (
    <>
      <JsonLd schema={cmsBlogJsonLd(seo)} />
      <RenderRoutedContent
        doc={cmsPost as unknown as RoutedDoc}
        collection="posts"
      />
    </>
  );
}

async function loadLiveCmsPost(slug: string) {
  const { isEnabled } = await draftMode();
  let loaded = await findLivePostBySlug(slug, isEnabled);
  if (!loaded.ok && isDatabaseTimeout(loaded.error)) {
    console.error("[cms] blog post lookup timed out", slug, loaded.error);
    // Stop prerendering so a timeout cannot be cached as notFound() or fail the build.
    // The lookup runs again on the request.
    await connection();
    loaded = await findLivePostBySlug(slug, isEnabled);
  }
  if (!loaded.ok) {
    console.error("[cms] blog post lookup failed", slug, loaded.error);
    const error = loaded.error;
    throw error instanceof Error ? error : new Error("Blog post lookup failed");
  }
  if (!loaded.doc || (!isEnabled && !isLivePost(loaded.doc))) notFound();
  return loaded.doc;
}

export default async function CmsWrappedBlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (REMOVED_BLOG_SLUGS.has(slug)) notFound();
  return (
    <CMSRoute path={`/blog/${slug}`}>
      <BlogPostPage params={params} />
    </CMSRoute>
  );
}
