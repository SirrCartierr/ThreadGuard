export const CATEGORIES = ['important', 'transactional', 'promotional', 'social', 'spam', 'other'];

// Small, synthetic examples make the first run useful without sharing mail.
// They are starting points for a prototype, not a validated production corpus.
export const SEEDS = {
  important: [
    "Jadual kuliah semester baharu telah dikemas kini",
    "Jemputan temu duga latihan industri",
    "Peringatan tarikh akhir penghantaran tugasan",
    "Mesyuarat penyelia projek penyelidikan esok",
    "Makluman penting peperiksaan akhir pelajar",
    'Meeting with the project team tomorrow agenda and notes', 'University lecture timetable updated for next semester',
    'Your supervisor sent feedback on the assignment', 'Interview invitation for the software engineering internship',
    'Please review the project report before our meeting', 'Personal message from a friend about dinner plans',
    'Appointment reminder from your clinic doctor', 'Important notice from student administration',
    'Team discussion about the deadline and next steps', 'Your lecturer shared the exam schedule'
  ],
  transactional: [
    "Resit bayaran transaksi bank anda berjaya",
    "Pengesahan pesanan anda telah diterima",
    "Kod pengesahan untuk log masuk akaun",
    "Bungkusan anda sedang dihantar",
    "Bayaran balik telah diproses",
    'Payment receipt for your order invoice', 'Your package has shipped tracking delivery',
    'Your verification code for signing in', 'Bank transfer confirmation transaction receipt',
    'Order confirmed purchase total and shipping address', 'Your refund has been processed',
    'Security alert new sign in to your account', 'Your booking confirmation and reservation details',
    'Invoice payment received thank you for your purchase', 'Reset your password using this verification link'
  ],
  promotional: [
    "Jualan murah diskaun istimewa hari ini",
    "Tawaran eksklusif baucar penghantaran percuma",
    "Promosi hujung minggu beli sekarang",
    "Nikmati diskaun pembelian produk terpilih",
    "Buletin mingguan promosi terkini",
    'Flash sale today save 50 percent on selected products', 'Exclusive discount coupon shop the latest offers',
    'Your weekly deals newsletter special promotion', 'Limited time offer free shipping sale ends tonight',
    'New arrivals shop our collection and save', 'Weekend sale promo code for your next purchase',
    'Marketing newsletter discover our latest products', 'Claim your member discount and exclusive deals',
    'Black Friday offers save on selected items', 'Weekly digest newsletter product updates and offers'
  ],
  social: [
    "Pengikut baharu pada profil anda",
    "Rakan anda menyukai gambar anda",
    "Komen baharu pada hantaran anda",
    "Permintaan sambungan baharu daripada rakan",
    "Anda disebut dalam hantaran rakan",
    'Someone liked your post and commented on your photo', 'You have a new follower on social media',
    'Your friend mentioned you in a post', 'New connection request on your social profile',
    'See notifications from your friends and messages', 'Someone reacted to your update',
    'Your weekly social activity digest', 'People you may know follow their profiles',
    'New comment on your shared photo', 'Your post received new likes and reactions'
  ],
  spam: [
    "Tahniah anda memenangi hadiah wang tunai tuntut segera",
    "Pelaburan pulangan tinggi dijamin tanpa risiko",
    "Pemenang cabutan bertuah tuntut hadiah sekarang",
    "Hantar maklumat bank untuk tuntutan wang hadiah",
    "Keuntungan berganda dijamin pelaburan segera",
    'You won a cash prize claim your reward now', 'Urgent lottery winner send your details to collect',
    'Guaranteed crypto profits double your money investment', 'Unclaimed inheritance transfer funds immediately',
    'Click now to claim your free cash reward', 'You have been selected for a secret prize',
    'Urgent wealthy beneficiary release funds with fee', 'Risk free investment guaranteed returns act now',
    'Lottery jackpot winner claim prize before expiry', 'Suspicious prize claim send bank details now'
  ],
  other: [
    "Berita komuniti dan aktiviti setempat",
    "Maklumat umum acara tahunan",
    "Perubahan waktu operasi kaunter",
    "Siaran buletin komuniti bulanan",
    "Makluman kemas kini perkhidmatan awam",
    'Document archive reference for the monthly bulletin', 'Community bulletin issue and general announcements',
    'Information about the public event programme', 'General update to the service documentation',
    'Notes from the community discussion forum', 'Monthly community bulletin and announcements',
    'Public notice about opening hours', 'Information about the organization annual report',
    'General service update and information', 'Event programme and venue information'
  ]
};

export const SEED_COUNT = Object.values(SEEDS).flat().length;
