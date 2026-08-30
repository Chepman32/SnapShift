import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import Feather from 'react-native-vector-icons/Feather';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { theme } from '../../theme';
import type { HistoryFilter, HistoryItem } from '../../types/image';
import { useHistoryStore } from '../../store/useHistoryStore';
import { AppText } from '../../components/common/AppText';
import { EmptyState } from '../../components/common/EmptyState';
import { PressableScale } from '../../components/common/PressableScale';
import { SearchBar } from '../../components/common/SearchBar';
import { HistoryFilterSheet } from '../../components/conversion/HistoryFilterSheet';
import {
  formatBytes,
  formatDateLabel,
  formatRelativeTime,
} from '../../utils/formatters';
import { FORMAT_LABELS } from '../../utils/formats';
import { analytics } from '../../services/analytics/analyticsService';
import { ImageDetailModal } from '../../components/conversion/ImageDetailModal';
import { UndoSnackbar } from '../../components/common/UndoSnackbar';
import { countActiveHistoryFilters } from '../../utils/historyFilters';

interface HistoryScreenProps {
  active: boolean;
  onGoHome: () => void;
}

interface CardProps {
  item: HistoryItem;
  onView: (item: HistoryItem) => void;
  onShare: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
}

const HistoryCard: React.FC<CardProps> = ({
  item,
  onView,
  onShare,
  onDelete,
}) => {
  const { t, i18n } = useTranslation(['history']);
  const savedBytes = Math.max(item.totalSizeBefore - item.totalSizeAfter, 0);
  const savedPercent =
    item.totalSizeBefore > 0
      ? Math.round((savedBytes / item.totalSizeBefore) * 100)
      : 0;

  const swipeLeft = () => (
    <View style={styles.swipeDelete}>
      <Feather name="trash-2" size={28} color={theme.colors.white} />
    </View>
  );

  const swipeRight = () => (
    <View style={styles.swipeShare}>
      <Feather name="share-2" size={28} color={theme.colors.white} />
    </View>
  );

  return (
    <Swipeable
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={swipeRight}
      renderRightActions={swipeLeft}
      onSwipeableOpen={direction => {
        if (direction === 'left') {
          onShare(item);
        }
        if (direction === 'right') {
          onDelete(item.id);
        }
      }}
    >
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.typeBadge,
              { backgroundColor: `${theme.formatColors[item.targetFormat]}26` },
            ]}
          >
            <AppText
              variant="captionLarge"
              color={theme.formatColors[item.targetFormat]}
            >
              {t('history:card.toFormatSaved', {
                format: FORMAT_LABELS[item.targetFormat],
                percent: savedPercent,
              })}
            </AppText>
          </View>
          <AppText variant="captionSmall" color={theme.colors.gray600}>
            {formatRelativeTime(item.createdAt, i18n.language)}
          </AppText>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Feather name="image" size={16} color={theme.colors.gray600} />
            <AppText
              variant="bodySmall"
              color={theme.colors.gray700}
              style={styles.metaLabel}
            >
              {t('history:card.images', { count: item.totalImages })}
            </AppText>
          </View>
          <AppText variant="bodySmall" color={theme.colors.gray600}>
            {t('history:card.savedBytes', { size: formatBytes(savedBytes) })}
          </AppText>
        </View>

        {item.failedCount > 0 ? (
          <View style={styles.partialRow}>
            <Feather name="alert-triangle" size={16} color={theme.colors.warning} />
            <AppText variant="bodySmall" color={theme.colors.gray700}>
              {t('history:card.failed', { count: item.failedCount })}
            </AppText>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.thumbnailRow}
          contentContainerStyle={styles.thumbnailContent}
        >
          {item.images.slice(0, 5).map((image, index) => {
            const isOverflow = index === 4 && item.images.length > 5;
            if (isOverflow) {
              return (
                <View key={image.id} style={styles.overflowThumb}>
                  <AppText variant="titleMedium" color={theme.colors.white}>
                    +{item.images.length - 4}
                  </AppText>
                </View>
              );
            }

            return (
              <Image
                key={image.id}
                source={{ uri: image.outputUri }}
                style={styles.thumbnail}
              />
            );
          })}
        </ScrollView>

        <View style={styles.cardActions}>
          <PressableScale
            onPress={() => onView(item)}
            style={styles.cardActionButton}
          >
            <Feather
              name="image"
              size={18}
              color={theme.colors.primary}
            />
            <AppText
              variant="captionLarge"
              color={theme.colors.primary}
              style={styles.actionLabel}
            >
              {t('history:actions.view')}
            </AppText>
          </PressableScale>

          <PressableScale
            onPress={() => onShare(item)}
            style={styles.cardActionButton}
          >
            <Feather name="share-2" size={18} color={theme.colors.gray700} />
            <AppText
              variant="captionLarge"
              color={theme.colors.gray700}
              style={styles.actionLabel}
            >
              {t('history:actions.share')}
            </AppText>
          </PressableScale>

          <PressableScale
            onPress={() => onDelete(item.id)}
            style={styles.cardActionButton}
          >
            <Feather name="trash-2" size={18} color={theme.colors.error} />
            <AppText
              variant="captionLarge"
              color={theme.colors.error}
              style={styles.actionLabel}
            >
              {t('history:actions.delete')}
            </AppText>
          </PressableScale>
        </View>
      </View>
    </Swipeable>
  );
};

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  active,
  onGoHome,
}) => {
  const { t, i18n } = useTranslation(['common', 'history']);
  const insets = useSafeAreaInsets();

  const history = useHistoryStore(state => state.history);
  const filter = useHistoryStore(state => state.filter);
  const setFilter = useHistoryStore(state => state.setFilter);
  const clearFilter = useHistoryStore(state => state.clearFilter);
  const deleteHistoryItem = useHistoryStore(state => state.deleteHistoryItem);
  const addHistoryItem = useHistoryStore(state => state.addHistoryItem);
  const hydrate = useHistoryStore(state => state.hydrate);
  const loadMore = useHistoryStore(state => state.loadMore);
  const filteredHistory = useHistoryStore(state => state.filteredHistory);
  const pagedHistory = useHistoryStore(state => state.pagedHistory);

  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewingItem, setViewingItem] = useState<HistoryItem | undefined>();
  const [deletedItem, setDeletedItem] = useState<HistoryItem | undefined>();

  useEffect(() => {
    if (active) {
      analytics.track('screen_viewed', { screen: 'history' });
    }
  }, [active]);

  const visibleItems = pagedHistory();
  const filtered = filteredHistory();
  const activeFilterCount = countActiveHistoryFilters(filter);

  const emptyMode = useMemo(() => {
    if (history.length === 0) {
      return 'empty';
    }

    if (filter.query.length > 0 && filtered.length === 0) {
      return 'search';
    }

    if (filtered.length === 0) {
      return 'filtered';
    }

    return 'list';
  }, [filter.query.length, filtered.length, history.length]);

  const refresh = async () => {
    setRefreshing(true);
    await hydrate();
    setRefreshing(false);
  };

  const handleShare = async (item: HistoryItem) => {
    const first = item.images[0]?.outputUri;
    await Share.share({
      title: t('history:share.title'),
      message: t('history:share.message', { count: item.successCount }),
      url: first,
    });
  };

  const handleDelete = (id: string) => {
    const item = history.find(candidate => candidate.id === id);
    if (!item) {
      return;
    }
    deleteHistoryItem(id);
    setDeletedItem(item);
  };

  const applyFilter = (next: HistoryFilter) => {
    setFilter(next);
    setShowFilters(false);
  };

  return (
    <View style={styles.container}>
      <View
        style={[styles.header, { paddingTop: insets.top + theme.spacing.md }]}
      >
        <View style={styles.titleRow}>
          <AppText variant="displayMedium">{t('history:title')}</AppText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('history:filters.title')}
            onPress={() => setShowFilters(true)}
            style={styles.filterButton}
          >
            <Feather name="filter" size={20} color={theme.colors.gray700} />
            {activeFilterCount > 0 ? (
              <View style={styles.filterBadge}>
                <AppText variant="captionSmall" color={theme.colors.white}>
                  {activeFilterCount}
                </AppText>
              </View>
            ) : null}
          </PressableScale>
        </View>

        <SearchBar
          value={filter.query}
          onChangeText={value => setFilter({ query: value })}
          placeholder={t('history:searchPlaceholder')}
          clearLabel={t('history:clearSearch')}
        />
      </View>

      <View style={styles.listArea}>
        {emptyMode === 'empty' ? (
          <EmptyState
            icon="clock"
            title={t('history:empty.title')}
            subtitle={t('history:empty.subtitle')}
            ctaLabel={t('history:empty.cta')}
            onPressCta={onGoHome}
          />
        ) : null}

        {emptyMode === 'search' ? (
          <EmptyState
            icon="search"
            title={t('history:noResults.title')}
            subtitle={t('history:noResults.subtitle')}
          />
        ) : null}

        {emptyMode === 'filtered' ? (
          <EmptyState
            icon="filter"
            title={t('history:noMatching.title')}
            subtitle={t('history:noMatching.subtitle')}
            ctaLabel={t('history:noMatching.cta')}
            onPressCta={clearFilter}
          />
        ) : null}

        {emptyMode === 'list' ? (
          <FlatList
            data={visibleItems}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                tintColor={theme.colors.primary}
                onRefresh={refresh}
              />
            }
            onEndReachedThreshold={0.2}
            onEndReached={() => {
              if (visibleItems.length < filtered.length) {
                loadMore();
              }
            }}
            renderItem={({ item, index }) => {
              const previous = visibleItems[index - 1];
              const showDateHeader =
                !previous ||
                previous.createdAt.slice(0, 10) !== item.createdAt.slice(0, 10);

              return (
                <View>
                  {showDateHeader ? (
                    <AppText
                      variant="captionLarge"
                      color={theme.colors.gray600}
                      style={styles.dateHeader}
                    >
                      {formatDateLabel(item.createdAt, i18n.language, {
                        today: t('history:date.today'),
                        yesterday: t('history:date.yesterday'),
                      })}
                    </AppText>
                  ) : null}

                  <HistoryCard
                    item={item}
                    onView={setViewingItem}
                    onShare={handleShare}
                    onDelete={handleDelete}
                  />
                </View>
              );
            }}
            ListFooterComponent={
              visibleItems.length < filtered.length ? (
                <View style={styles.footerLoading}>
                  <Feather
                    name="refresh-cw"
                    size={20}
                    color={theme.colors.primary}
                  />
                  <AppText
                    variant="captionLarge"
                    color={theme.colors.gray600}
                    style={styles.footerLabel}
                  >
                    {t('history:card.loadingMore')}
                  </AppText>
                </View>
              ) : null
            }
          />
        ) : null}
      </View>

      <HistoryFilterSheet
        visible={showFilters}
        filter={filter}
        onClose={() => setShowFilters(false)}
        onApply={applyFilter}
        onClear={clearFilter}
      />

      <ImageDetailModal
        images={viewingItem?.images.map(image => ({
          ...image,
          uri: image.outputUri,
          sourceUri: image.outputUri,
          thumbnailUri: image.outputUri,
        }))}
        visible={Boolean(viewingItem)}
        onClose={() => setViewingItem(undefined)}
        onReduceAgain={() => {
          setViewingItem(undefined);
          onGoHome();
        }}
      />

      {deletedItem ? (
        <UndoSnackbar
          message={t('history:undo.deleted')}
          undoLabel={t('history:undo.action')}
          onDismiss={() => setDeletedItem(undefined)}
          onUndo={() => {
            addHistoryItem(deletedItem);
            setDeletedItem(undefined);
          }}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.surfaceRaised,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    ...theme.shadows.level1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listArea: {
    flex: 1,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: 120,
  },
  dateHeader: {
    marginBottom: theme.spacing.xs,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: theme.colors.surfaceRaised,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.level2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typeBadge: {
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
  },
  metaRow: {
    marginTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaLabel: {
    marginLeft: 6,
  },
  thumbnailRow: {
    marginTop: theme.spacing.sm,
  },
  partialRow: {
    minHeight: 32,
    marginTop: theme.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: theme.spacing.xs,
  },
  thumbnailContent: {
    columnGap: theme.spacing.xs,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  overflowThumb: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.thumbnailOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActions: {
    marginTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardActionButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    marginLeft: 6,
  },
  swipeDelete: {
    width: 100,
    marginBottom: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeShare: {
    width: 100,
    marginBottom: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoading: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  footerLabel: {
    marginLeft: theme.spacing.xs,
  },
});
