import {Suspense} from 'react';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import classNames from 'classnames';
import {dehydrate, HydrationBoundary, QueryClient} from '@tanstack/react-query';
import {type CalendarMonth, getKoreanToday, parseMonth, toMonthParam} from '@plan-for-myself/shared/date';
import {formatStatsTitle, isBeforeFirstRecord} from '@plan-for-myself/shared/study-record-stats';
import {isFutureMonth, statsPath} from '@plan-for-myself/shared/study-record';
import {redirectIfUnauthorized} from '@/auth/server-unauthorized';
import HandledErrorBoundary from '@/shared/components/HandledErrorBoundary';
import LoadingSpinner from '@/shared/components/LoadingSpinner';
import layout from '@/shared/styles/layout.module.scss';
import {serverStudyRecordQueries, serverStudyRecordStatsQueries} from '@/study-record/server-queries';
import FetchedStatsSection from '@/study-record-stats/components/FetchedStatsSection';
import StatsPageHeader from '@/study-record-stats/components/StatsPageHeader';
import styles from './page.module.scss';

interface PageProps {
  params: Promise<{year: string; month: string}>;
}

interface PrefetchedStatsProps {
  month: CalendarMonth;
  today: string;
}

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const viewMonth = parseMonth(await params);

  return viewMonth && !isFutureMonth(getKoreanToday(), viewMonth) ? {title: formatStatsTitle(viewMonth)} : {};
}

export default async function Page({params}: PageProps) {
  const viewMonth = parseMonth(await params);

  const today = getKoreanToday();

  if (!viewMonth || isFutureMonth(today, viewMonth)) {
    notFound();
  }

  return (
    <div className={layout.shell}>
      <div className={classNames(layout.centered, layout.narrow)}>
        <Suspense
          fallback={
            <>
              <StatsPageHeader firstRecordDate={null} month={viewMonth} today={today} />
              <main className={styles.body}>
                <LoadingSpinner />
              </main>
            </>
          }
        >
          <PrefetchedStats month={viewMonth} today={today} />
        </Suspense>
      </div>
    </div>
  );
}

/* 머리가 첫 기록 날짜를 쓰므로 머리까지 HydrationBoundary 안에 둔다. 받기에 실패해도 던지지 않아야 오류가 나도 머리(나갈 길)가 남는다 */
async function PrefetchedStats({month, today}: PrefetchedStatsProps) {
  const queryClient = new QueryClient();
  const overviewOptions = serverStudyRecordStatsQueries.overview.options(today);
  /* 401만 로그인 화면으로 보내고 나머지 실패는 삼켜 머리를 남긴다 */
  const ignoreUnlessUnauthorized = (error: unknown) => redirectIfUnauthorized(error, statsPath(month));

  await Promise.all([
    queryClient
      .query(serverStudyRecordStatsQueries.monthly.options(toMonthParam(month), today))
      .catch(ignoreUnlessUnauthorized),
    queryClient.query(overviewOptions).catch(ignoreUnlessUnauthorized),
    queryClient.query(serverStudyRecordQueries.list.options(toMonthParam(month))).catch(ignoreUnlessUnauthorized),
  ]);

  const overview = queryClient.getQueryData(overviewOptions.queryKey);

  if (overview && isBeforeFirstRecord(month, overview.firstRecordDate)) {
    notFound();
  }

  const firstRecordDate = overview?.firstRecordDate ?? null;

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <StatsPageHeader firstRecordDate={firstRecordDate} month={month} today={today} />
      <main className={styles.body}>
        <HandledErrorBoundary>
          <Suspense fallback={<LoadingSpinner />}>
            <FetchedStatsSection month={month} today={today} />
          </Suspense>
        </HandledErrorBoundary>
      </main>
    </HydrationBoundary>
  );
}
