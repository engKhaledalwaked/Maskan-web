<template>
  <section v-if="eligibleBooking" class="review-form">
    <h3>{{ $t('reviews.write_title') }}</h3>
    <p class="review-form-helper">{{ $t('reviews.write_helper') }}</p>

    <div class="rating-input" role="radiogroup" :aria-label="$t('reviews.rating_label')">
      <button
        v-for="i in 5"
        :key="i"
        type="button"
        class="rating-star"
        :class="{ filled: i <= rating }"
        :aria-checked="i === rating"
        role="radio"
        @click="rating = i"
      >
        ★
      </button>
    </div>

    <textarea
      v-model="comment"
      class="form-input review-textarea"
      :placeholder="$t('reviews.comment_placeholder')"
      maxlength="1000"
      rows="3"
    ></textarea>

    <p v-if="errorMessage" class="status-message error">{{ errorMessage }}</p>
    <p v-if="successMessage" class="status-message success">{{ successMessage }}</p>

    <button
      class="btn btn-primary"
      :disabled="!rating || isSubmitting"
      @click="submit"
    >
      {{ isSubmitting ? $t('common.loading') : $t('reviews.submit') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { isWithinReviewWindow } from '~~/shared/reviewWindow'

const props = defineProps<{ propertyId: string }>()
const emit = defineEmits<{ submitted: [] }>()

const { t } = useI18n()
const { getAuthHeaders, isAuthenticated } = useAuth()

const eligibleBooking = ref<any>(null)
const rating = ref(0)
const comment = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// Mirror the server rule (shared util): reviews open from the start of the stay
// until one week after it ends, so the form only appears while the user can post.
async function findEligibleBooking() {
  if (!isAuthenticated.value) return
  try {
    const response = await $fetch<any>('/api/bookings?scope=tenant', {
      headers: await getAuthHeaders(),
    })
    if (response.success) {
      const bookings = response.data?.bookings || []
      eligibleBooking.value = bookings.find(
        (b: any) =>
          b.building?.id === props.propertyId &&
          ['confirmed', 'completed'].includes(b.status) &&
          isWithinReviewWindow(b),
      ) || null
    }
  } catch {
    eligibleBooking.value = null
  }
}

async function submit() {
  if (!rating.value || !eligibleBooking.value) return
  isSubmitting.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const response = await $fetch<any>(`/api/properties/${props.propertyId}/reviews`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        rating: rating.value,
        comment: comment.value,
        bookingId: eligibleBooking.value.id,
      },
    })

    if (!response.success) {
      errorMessage.value = response.error?.message || t('reviews.failed')
      return
    }

    successMessage.value = t('reviews.success')
    rating.value = 0
    comment.value = ''
    eligibleBooking.value = null
    emit('submitted')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('reviews.failed')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(findEligibleBooking)
watch(() => props.propertyId, findEligibleBooking)
</script>

<style scoped>
.review-form {
  margin-top: var(--space-md);
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.review-form h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-md);
}

.review-form-helper {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin: 0;
}

.rating-input {
  display: flex;
  gap: 0.25rem;
}

.rating-star {
  background: transparent;
  border: none;
  font-size: 26px;
  color: var(--color-border);
  cursor: pointer;
}

.rating-star.filled {
  color: var(--color-cta);
}

.review-textarea {
  resize: vertical;
}

.status-message {
  border-radius: var(--radius-sm);
  padding: var(--space-sm);
  font-size: var(--fs-sm);
  margin: 0;
}

.status-message.error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.status-message.success {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
</style>
