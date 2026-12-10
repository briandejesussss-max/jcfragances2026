import { loadAdminReviews } from '@/controllers/admin-data.controller';
import { ReviewsModeration } from '@/views/admin/reviews/ReviewsModeration';
import { SiteFeedbackList } from '@/views/admin/reviews/SiteFeedbackList';

export default async function ReviewsPage() {
  const { reviews, names, siteFeedback } = await loadAdminReviews();
  return (
    <>
      <ReviewsModeration reviews={reviews} names={names} />
      <SiteFeedbackList items={siteFeedback} />
    </>
  );
}
