import * as articleGames from './20261121_000000_add_article_games';
import * as getInvolvedPage from './20261123_000000_add_get_involved_page';
import * as newsletterSignups from './20261201_000000_add_newsletter_signups';
import * as mediaCaptionAndShoot from './20261203_000000_media_caption_and_shoot';
import * as opinionSingleton from './20261117_000000_opinion_layout_singleton';
import * as migration_20260211_224237_initial_baseline from './20260211_224237_initial_baseline';
import * as migration_20260213_223303_remove_copy_workflow from './20260213_223303_remove_copy_workflow';
import * as migration_20260217_015404_add_photographer_to_media from './20260217_015404_add_photographer_to_media';
import * as migration_20260310_211734_add_user_slug from './20260310_211734_add_user_slug';
import * as migration_20260316_144021_add_layout_top4 from './20260316_144021_add_layout_top4';
import * as migration_20260316_145613_remove_editorial_section from './20260316_145613_remove_editorial_section';
import * as migration_20260317_200000_add_opinion_type_and_caption from './20260317_200000_add_opinion_type_and_caption';
import * as migration_20260320_200000_add_write_in_authors from './20260320_200000_add_write_in_authors';
import * as migration_20260321_055436_add_opinion_page_layout from './20260321_055436_add_opinion_page_layout';
import * as migration_20260321_200000_add_layout_template from './20260321_200000_add_layout_template';
import * as migration_20260321_210000_add_layout_sections_and_volume from './20260321_210000_add_layout_sections_and_volume';
import * as migration_20260322_200000_add_seo_fields from './20260322_200000_add_seo_fields';
import * as migration_20260322_210000_add_media_source_url from './20260322_210000_add_media_source_url';
import * as migration_20260322_220000_add_more_to_opinion_type_enum from './20260322_220000_add_more_to_opinion_type_enum';
import * as migration_20260322_230000_add_write_in_photographer_to_media from './20260322_230000_add_write_in_photographer_to_media';
import * as migration_20260322_231000_add_user_retired from './20260322_231000_add_user_retired';
import * as migration_20260324_220000_add_user_seen_newsroom_notice from './20260324_220000_add_user_seen_newsroom_notice';
import * as migration_20260328_000000_add_user_one_liner from './20260328_000000_add_user_one_liner';
import * as migration_20260328_100000_add_submissions from './20260328_100000_add_submissions';
import * as migration_20260328_200000_add_event_submissions from './20260328_200000_add_event_submissions';
import * as migration_20260328_300000_add_features_page_layout from './20260328_300000_add_features_page_layout';
import * as migration_20260329_100000_add_follytechnic from './20260329_100000_add_follytechnic';
import * as migration_20260331_100000_add_photofeature from './20260331_100000_add_photofeature';
import * as migration_20260401_000000_add_theme_and_logos from './20260401_000000_add_theme_and_logos';
import * as migration_20260401_010000_add_seo_global from './20260401_010000_add_seo_global';
import * as migration_20260402_000000_add_staff_page_layout from './20260402_000000_add_staff_page_layout';
import * as migration_20260402_100000_add_media_title from './20260402_100000_add_media_title';
import * as migration_20260404_000000_add_header_animation from './20260404_000000_add_header_animation';
import * as migration_20260405_000000_migrate_title_to_richtext from './20260405_000000_migrate_title_to_richtext';
import * as migration_20260409_000000_backfill_plain_title from './20260409_000000_backfill_plain_title';
import * as migration_20260420_000000_add_live_articles from './20260420_000000_add_live_articles';
import * as migration_20260423_000000_layout_versions_and_remove_edition from './20260423_000000_layout_versions_and_remove_edition';
import * as migration_20260423_010000_add_articles_last_modified_by from './20260423_010000_add_articles_last_modified_by';
import * as migration_20260423_020000_add_gemini_to_layout_skeleton from './20260423_020000_add_gemini_to_layout_skeleton';
import * as migration_20260423_030000_add_header_animation_enabled from './20260423_030000_add_header_animation_enabled';
import * as migration_20260423_040000_add_last_modified_by_to_layout_live_theme from './20260423_040000_add_last_modified_by_to_layout_live_theme';
import * as migration_20260424_000000_add_news_more_seo_fields from './20260424_000000_add_news_more_seo_fields';
import * as migration_20260424_010000_add_breaking_news from './20260424_010000_add_breaking_news';
import * as migration_20260424_020000_add_device_tokens from './20260424_020000_add_device_tokens';
import * as migration_20260428_000000_add_media_image_sizes from './20260428_000000_add_media_image_sizes';
import * as migration_20260428_100000_add_audio_transcription from './20260428_100000_add_audio_transcription';
import * as migration_20260506_000000_add_articles_legacy_archive from './20260506_000000_add_articles_legacy_archive';
import * as migration_20260506_010000_add_articles_legacy_id_and_category from './20260506_010000_add_articles_legacy_id_and_category';
import * as migration_20260506_020000_add_articles_plain_content from './20260506_020000_add_articles_plain_content';
import * as migration_20260507_000000_add_articles_previous_slug from './20260507_000000_add_articles_previous_slug';
import * as migration_20260507_010000_add_legacy_shortlinks from './20260507_010000_add_legacy_shortlinks';
import * as migration_20260906_000000_fix_schema_drift from './20260906_000000_fix_schema_drift'
import * as migration_20260909_000000_add_focal_point_acknowledged from './20260909_000000_add_focal_point_acknowledged'
import * as migration_20260922_000000_add_staff_business_manager from './20260922_000000_add_staff_business_manager'
import * as migration_20261022_000000_add_sports_page_layout from './20261022_000000_add_sports_page_layout'
import * as migration_20261022_010000_add_schools_and_game_result from './20261022_010000_add_schools_and_game_result'
import * as migration_20261022_020000_add_article_sport from './20261022_020000_add_article_sport'
import * as migration_20261112_000000_add_user_portfolio from './20261112_000000_add_user_portfolio'
import * as migration_20261112_000000_add_news_page_layout from './20261112_000000_add_news_page_layout'
import * as migration_20261112_010000_add_student_gov_updates from './20261112_010000_add_student_gov_updates'
import * as migration_20261113_000000_add_student_gov_terms from './20261113_000000_add_student_gov_terms'
import * as migration_20261119_000000_add_redirects from './20261119_000000_add_redirects'

export const migrations = [
  {
    up: migration_20260211_224237_initial_baseline.up,
    down: migration_20260211_224237_initial_baseline.down,
    name: '20260211_224237_initial_baseline',
  },
  {
    up: migration_20260213_223303_remove_copy_workflow.up,
    down: migration_20260213_223303_remove_copy_workflow.down,
    name: '20260213_223303_remove_copy_workflow',
  },
  {
    up: migration_20260217_015404_add_photographer_to_media.up,
    down: migration_20260217_015404_add_photographer_to_media.down,
    name: '20260217_015404_add_photographer_to_media',
  },
  {
    up: migration_20260310_211734_add_user_slug.up,
    down: migration_20260310_211734_add_user_slug.down,
    name: '20260310_211734_add_user_slug',
  },
  {
    up: migration_20260316_144021_add_layout_top4.up,
    down: migration_20260316_144021_add_layout_top4.down,
    name: '20260316_144021_add_layout_top4',
  },
  {
    up: migration_20260316_145613_remove_editorial_section.up,
    down: migration_20260316_145613_remove_editorial_section.down,
    name: '20260316_145613_remove_editorial_section',
  },
  {
    up: migration_20260317_200000_add_opinion_type_and_caption.up,
    down: migration_20260317_200000_add_opinion_type_and_caption.down,
    name: '20260317_200000_add_opinion_type_and_caption',
  },
  {
    up: migration_20260320_200000_add_write_in_authors.up,
    down: migration_20260320_200000_add_write_in_authors.down,
    name: '20260320_200000_add_write_in_authors',
  },
  {
    up: migration_20260321_055436_add_opinion_page_layout.up,
    down: migration_20260321_055436_add_opinion_page_layout.down,
    name: '20260321_055436_add_opinion_page_layout',
  },
  {
    up: migration_20260321_200000_add_layout_template.up,
    down: migration_20260321_200000_add_layout_template.down,
    name: '20260321_200000_add_layout_template',
  },
  {
    up: migration_20260321_210000_add_layout_sections_and_volume.up,
    down: migration_20260321_210000_add_layout_sections_and_volume.down,
    name: '20260321_210000_add_layout_sections_and_volume',
  },
  {
    up: migration_20260322_200000_add_seo_fields.up,
    down: migration_20260322_200000_add_seo_fields.down,
    name: '20260322_200000_add_seo_fields',
  },
  {
    up: migration_20260322_210000_add_media_source_url.up,
    down: migration_20260322_210000_add_media_source_url.down,
    name: '20260322_210000_add_media_source_url',
  },
  {
    up: migration_20260322_220000_add_more_to_opinion_type_enum.up,
    down: migration_20260322_220000_add_more_to_opinion_type_enum.down,
    name: '20260322_220000_add_more_to_opinion_type_enum',
  },
  {
    up: migration_20260322_230000_add_write_in_photographer_to_media.up,
    down: migration_20260322_230000_add_write_in_photographer_to_media.down,
    name: '20260322_230000_add_write_in_photographer_to_media',
  },
  {
    up: migration_20260322_231000_add_user_retired.up,
    down: migration_20260322_231000_add_user_retired.down,
    name: '20260322_231000_add_user_retired',
  },
  {
    up: migration_20260324_220000_add_user_seen_newsroom_notice.up,
    down: migration_20260324_220000_add_user_seen_newsroom_notice.down,
    name: '20260324_220000_add_user_seen_newsroom_notice',
  },
  {
    up: migration_20260328_000000_add_user_one_liner.up,
    down: migration_20260328_000000_add_user_one_liner.down,
    name: '20260328_000000_add_user_one_liner',
  },
  {
    up: migration_20260328_100000_add_submissions.up,
    down: migration_20260328_100000_add_submissions.down,
    name: '20260328_100000_add_submissions',
  },
  {
    up: migration_20260328_200000_add_event_submissions.up,
    down: migration_20260328_200000_add_event_submissions.down,
    name: '20260328_200000_add_event_submissions',
  },
  {
    up: migration_20260328_300000_add_features_page_layout.up,
    down: migration_20260328_300000_add_features_page_layout.down,
    name: '20260328_300000_add_features_page_layout',
  },
  {
    up: migration_20260329_100000_add_follytechnic.up,
    down: migration_20260329_100000_add_follytechnic.down,
    name: '20260329_100000_add_follytechnic',
  },
  {
    up: migration_20260331_100000_add_photofeature.up,
    down: migration_20260331_100000_add_photofeature.down,
    name: '20260331_100000_add_photofeature',
  },
  {
    up: migration_20260401_000000_add_theme_and_logos.up,
    down: migration_20260401_000000_add_theme_and_logos.down,
    name: '20260401_000000_add_theme_and_logos',
  },
  {
    up: migration_20260401_010000_add_seo_global.up,
    down: migration_20260401_010000_add_seo_global.down,
    name: '20260401_010000_add_seo_global',
  },
  {
    up: migration_20260402_000000_add_staff_page_layout.up,
    down: migration_20260402_000000_add_staff_page_layout.down,
    name: '20260402_000000_add_staff_page_layout',
  },
  {
    up: migration_20260402_100000_add_media_title.up,
    down: migration_20260402_100000_add_media_title.down,
    name: '20260402_100000_add_media_title',
  },
  {
    up: migration_20260404_000000_add_header_animation.up,
    down: migration_20260404_000000_add_header_animation.down,
    name: '20260404_000000_add_header_animation',
  },
  {
    up: migration_20260405_000000_migrate_title_to_richtext.up,
    down: migration_20260405_000000_migrate_title_to_richtext.down,
    name: '20260405_000000_migrate_title_to_richtext',
  },
  {
    up: migration_20260409_000000_backfill_plain_title.up,
    down: migration_20260409_000000_backfill_plain_title.down,
    name: '20260409_000000_backfill_plain_title',
  },
  {
    up: migration_20260420_000000_add_live_articles.up,
    down: migration_20260420_000000_add_live_articles.down,
    name: '20260420_000000_add_live_articles',
  },
  {
    up: migration_20260423_000000_layout_versions_and_remove_edition.up,
    down: migration_20260423_000000_layout_versions_and_remove_edition.down,
    name: '20260423_000000_layout_versions_and_remove_edition',
  },
  {
    up: migration_20260423_010000_add_articles_last_modified_by.up,
    down: migration_20260423_010000_add_articles_last_modified_by.down,
    name: '20260423_010000_add_articles_last_modified_by',
  },
  {
    up: migration_20260423_020000_add_gemini_to_layout_skeleton.up,
    down: migration_20260423_020000_add_gemini_to_layout_skeleton.down,
    name: '20260423_020000_add_gemini_to_layout_skeleton',
  },
  {
    up: migration_20260423_030000_add_header_animation_enabled.up,
    down: migration_20260423_030000_add_header_animation_enabled.down,
    name: '20260423_030000_add_header_animation_enabled',
  },
  {
    up: migration_20260423_040000_add_last_modified_by_to_layout_live_theme.up,
    down: migration_20260423_040000_add_last_modified_by_to_layout_live_theme.down,
    name: '20260423_040000_add_last_modified_by_to_layout_live_theme',
  },
  {
    up: migration_20260424_000000_add_news_more_seo_fields.up,
    down: migration_20260424_000000_add_news_more_seo_fields.down,
    name: '20260424_000000_add_news_more_seo_fields',
  },
  {
    up: migration_20260424_010000_add_breaking_news.up,
    down: migration_20260424_010000_add_breaking_news.down,
    name: '20260424_010000_add_breaking_news',
  },
  {
    up: migration_20260424_020000_add_device_tokens.up,
    down: migration_20260424_020000_add_device_tokens.down,
    name: '20260424_020000_add_device_tokens',
  },
  {
    up: migration_20260428_000000_add_media_image_sizes.up,
    down: migration_20260428_000000_add_media_image_sizes.down,
    name: '20260428_000000_add_media_image_sizes',
  },
  {
    up: migration_20260428_100000_add_audio_transcription.up,
    down: migration_20260428_100000_add_audio_transcription.down,
    name: '20260428_100000_add_audio_transcription',
  },
  {
    up: migration_20260506_000000_add_articles_legacy_archive.up,
    down: migration_20260506_000000_add_articles_legacy_archive.down,
    name: '20260506_000000_add_articles_legacy_archive',
  },
  {
    up: migration_20260506_010000_add_articles_legacy_id_and_category.up,
    down: migration_20260506_010000_add_articles_legacy_id_and_category.down,
    name: '20260506_010000_add_articles_legacy_id_and_category',
  },
  {
    up: migration_20260506_020000_add_articles_plain_content.up,
    down: migration_20260506_020000_add_articles_plain_content.down,
    name: '20260506_020000_add_articles_plain_content',
  },
  {
    up: migration_20260507_000000_add_articles_previous_slug.up,
    down: migration_20260507_000000_add_articles_previous_slug.down,
    name: '20260507_000000_add_articles_previous_slug',
  },
  {
    up: migration_20260507_010000_add_legacy_shortlinks.up,
    down: migration_20260507_010000_add_legacy_shortlinks.down,
    name: '20260507_010000_add_legacy_shortlinks',
  },
  {
    up: migration_20260906_000000_fix_schema_drift.up,
    down: migration_20260906_000000_fix_schema_drift.down,
    name: '20260906_000000_fix_schema_drift',
  },
  {
    up: migration_20260909_000000_add_focal_point_acknowledged.up,
    down: migration_20260909_000000_add_focal_point_acknowledged.down,
    name: '20260909_000000_add_focal_point_acknowledged',
  },
  {
    up: migration_20260922_000000_add_staff_business_manager.up,
    down: migration_20260922_000000_add_staff_business_manager.down,
    name: '20260922_000000_add_staff_business_manager',
  },
  {
    up: migration_20261022_000000_add_sports_page_layout.up,
    down: migration_20261022_000000_add_sports_page_layout.down,
    name: '20261022_000000_add_sports_page_layout',
  },
  {
    up: migration_20261022_010000_add_schools_and_game_result.up,
    down: migration_20261022_010000_add_schools_and_game_result.down,
    name: '20261022_010000_add_schools_and_game_result',
  },
  {
    up: migration_20261022_020000_add_article_sport.up,
    down: migration_20261022_020000_add_article_sport.down,
    name: '20261022_020000_add_article_sport',
  },
  {
    up: migration_20261112_000000_add_user_portfolio.up,
    down: migration_20261112_000000_add_user_portfolio.down,
    name: '20261112_000000_add_user_portfolio',
  },
  {
    up: migration_20261112_000000_add_news_page_layout.up,
    down: migration_20261112_000000_add_news_page_layout.down,
    name: '20261112_000000_add_news_page_layout',
  },
  {
    up: migration_20261112_010000_add_student_gov_updates.up,
    down: migration_20261112_010000_add_student_gov_updates.down,
    name: '20261112_010000_add_student_gov_updates',
  },
  {
    up: migration_20261113_000000_add_student_gov_terms.up,
    down: migration_20261113_000000_add_student_gov_terms.down,
    name: '20261113_000000_add_student_gov_terms',
  },
  { up: opinionSingleton.up, down: opinionSingleton.down, name: '20261117_000000_opinion_layout_singleton' },
  {
    up: migration_20261119_000000_add_redirects.up,
    down: migration_20261119_000000_add_redirects.down,
    name: '20261119_000000_add_redirects',
  },
  { up: articleGames.up, down: articleGames.down, name: '20261121_000000_add_article_games' },
  { up: getInvolvedPage.up, down: getInvolvedPage.down, name: '20261123_000000_add_get_involved_page' },
  { up: newsletterSignups.up, down: newsletterSignups.down, name: '20261201_000000_add_newsletter_signups' },
  { up: mediaCaptionAndShoot.up, down: mediaCaptionAndShoot.down, name: '20261203_000000_media_caption_and_shoot' },
];
