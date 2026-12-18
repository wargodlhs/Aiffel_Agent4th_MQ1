-- PRD S5 확인용: 2026-12-18 하루치. DB/seed/generate-seed.mjs가 만든 파일입니다.

insert into stats_admanager (stat_date, ad_unit_code, ad_requests, responses, impressions, revenue_usd) values
  ('2026-12-18', '/0000/app_a/home_banner', 159848, 135870, 125000, 150),
  ('2026-12-18', '/0000/app_a/home_appopen', 12666, 10766, 9904, 89.14),
  ('2026-12-18', '/0000/app_a/detail_interstitial', 32200, 27370, 25180, 201.44),
  ('2026-12-18', '/0000/app_a/detail_rewarded', 12758, 10844, 9976, 119.71),
  ('2026-12-18', '/0000/app_a/feed_native', 39709, 33752, 31051, 108.68),
  ('2026-12-18', '/0000/app_a/board_banner', 117786, 100118, 92108, 110.53),
  ('2026-12-18', '/0000/app_a/board_interstitial', 20683, 17580, 16173, 129.38),
  ('2026-12-18', '/0000/app_a/my_banner', 75491, 64167, 59033, 70.84),
  ('2026-12-18', '/0000/app_a/settings_native', 21765, 18500, 17020, 59.57);

insert into stats_source_b (stat_date, ad_unit_code, ad_requests, responses, impressions, revenue_usd) values
  ('2026-12-18', '/0000/app_a/home_banner', 48189, 40960, 37683, 45.22),
  ('2026-12-18', '/0000/app_a/detail_interstitial', 9706, 8250, 7590, 60.72),
  ('2026-12-18', '/0000/app_a/detail_rewarded', 4275, 3633, 3342, 40.1),
  ('2026-12-18', '/0000/app_a/feed_native', 12698, 10793, 9929, 34.75),
  ('2026-12-18', '/0000/app_a/board_banner', 32279, 27437, 25242, 30.29),
  ('2026-12-18', '/0000/app_a/my_banner', 21111, 17944, 16508, 19.81),
  ('2026-12-18', '/0000/app_a/settings_native', 6563, 5578, 5131, 17.96);

insert into stats_source_c (stat_date, ad_unit_code, ad_requests, responses, impressions, revenue_usd) values
  ('2026-12-18', '/0000/app_a/home_banner', 32279, 27437, 25242, 30.29),
  ('2026-12-18', '/0000/app_a/home_appopen', 3553, 3020, 2778, 25),
  ('2026-12-18', '/0000/app_a/detail_rewarded', 2146, 1824, 1678, 20.14),
  ('2026-12-18', '/0000/app_a/feed_native', 8020, 6817, 6271, 21.95);
