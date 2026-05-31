<template>
  <section class="reviews">
    <header class="reviews-header">
      <h2>{{ $t('reviews.title') }}</h2>
      <span v-if="reviews.length" class="reviews-count">{{ reviews.length }}</span>
    </header>

    <div v-if="isLoading" class="reviews-skeleton">
      <p>{{ $t('common.loading') }}</p>
    </div>

    <p v-else-if="!reviews.length" class="reviews-empty">{{ $t('reviews.empty') }}</p>

    <ul v-else class="reviews-list">
      <li v-for="review in reviews" :key="review.id" class="review-item">
        <div class="review-head">
          <div class="reviewer">
            <img
              v-if="review.reviewer?.avatar_url"
              :src="review.reviewer.avatar_url"
              :alt="reviewerName(review.reviewer)"
              class="reviewer-avatar"
            />
            <div v-else class="reviewer-initials">
              {{ initials(review.reviewer) }}
            </div>
            <div>
              <strong>{{ reviewerName(review.reviewer) }}</strong>
              <small>{{ formatDate(review.created_at) }}</small>
            </div>
          </div>
          <div class="stars" :aria-label="`${review.rating}/5`">
            <span v-for="i in 5" :key="i" class="star" :class="{ filled: i <= review.rating }">★</span>
          </div>
        </div>
        <p v-if="review.comment" class="review-comment">{{ review.comment }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{ propertyId: string }>()
const { t, locale } = useI18n()

const reviews = ref<any[]>([])
const isLoading = ref(false)

async function loadReviews() {
  isLoading.value = true
  try {
    const response = await $fetch<any>(`/api/properties/${props.propertyId}/reviews`)
    if (response.success) reviews.value = response.data?.reviews || []
  } finally {
    isLoading.value = false
  }
}

function reviewerName(reviewer: any) {
  if (!reviewer) return t('reviews.anonymous')
  return [reviewer.first_name, reviewer.last_name].filter(Boolean).join(' ') || t('reviews.anonymous')
}

function initials(reviewer: any) {
  if (!reviewer) return '?'
  const name = reviewerName(reviewer)
  return name.split(/\s+/).slice(0, 2).map((p: string) => p[0]).join('').toUpperCase()
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-GB')
}

defineExpose({ refresh: loadReviews })
onMounted(loadReviews)
watch(() => props.propertyId, loadReviews)
</script>

<style scoped>
.reviews {
  margin-top: var(--space-xl);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
}

.reviews-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-md);
}

.reviews-header h2 {
  font-size: var(--fs-lg);
  color: var(--color-text-primary);
}

.reviews-count {
  background: var(--color-bg);
  color: var(--color-text-secondary);
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: var(--fs-xs);
  font-weight: 700;
}

.reviews-empty,
.reviews-skeleton {
  color: var(--color-text-secondary);
  text-align: center;
  padding: var(--space-md) 0;
}

.reviews-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.review-item {
  border-bottom: 1px solid var(--color-border-light);
  padding-bottom: var(--space-md);
}

.review-item:last-child {
  border-bottom: none;
}

.review-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-xs);
}

.reviewer {
  display: flex;
  gap: var(--space-sm);
  align-items: center;
}

.reviewer-avatar,
.reviewer-initials {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: var(--fs-sm);
  object-fit: cover;
}

.reviewer strong {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  display: block;
}

.reviewer small {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}

.stars { display: flex; gap: 2px; }
.star { color: var(--color-border); font-size: 18px; }
.star.filled { color: var(--color-cta); }

.review-comment {
  color: var(--color-text-secondary);
  margin: 0;
  line-height: 1.7;
}
</style>
