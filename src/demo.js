export function demoMessages(now = Date.now()) {
  const rows = [
    ['Shopee', 'offers@shopee.example', 'Midnight flash sale starts tonight', 'Save 50% on selected products. Shop the latest offers.', 8],
    ['USM Academic Office', 'academic@usm.example', 'Updated semester lecture timetable', 'Please review the updated university timetable for next semester.', 22],
    ['Prize Rewards', 'claim@rewards.example', 'You won a cash prize!', 'Claim your lottery reward now. Send your bank details.', 38],
    ['GitHub', 'notifications@github.example', 'Project discussion needs your review', 'Your team mentioned you in a project discussion.', 61],
    ['Lazada', 'deals@lazada.example', 'Your weekly deals newsletter', 'Exclusive discount coupon and special promotion inside.', 94],
    ['Maybank', 'alerts@bank.example', 'Transfer confirmation receipt', 'Your bank transfer payment has been confirmed.', 122],
    ['Instagram', 'updates@social.example', 'You have a new follower', 'See who liked your post and reacted to your photo.', 180],
    ['Career Office', 'careers@usm.example', 'Internship interview invitation', 'Your interview for the software engineering internship is scheduled.', 260],
    ['Food Delivery', 'news@delivery.example', 'Free shipping offer this weekend', 'Limited time sale and promotional coupon.', 430],
    ['Community Bulletin', 'bulletin@community.example', 'Monthly community bulletin', 'General announcements and public event programme.', 700]
  ];
  return rows.map(([sender, email, subject, snippet, minutes], i) => ({
    id: `demo-${i}`, sender: `${sender} <${email}>`, subject, snippet, receivedAt: now - minutes * 60000
  }));
}
