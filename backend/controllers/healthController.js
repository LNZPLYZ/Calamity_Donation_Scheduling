export default function getHealth(_req, res) {
  res.json({
    success: true,
    message: 'API is running',
  });
}
