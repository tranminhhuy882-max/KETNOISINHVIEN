# REST API — Kết Nối Sinh Viên

- Gốc: `/api`. Dữ liệu JSON (trừ API upload dùng `multipart/form-data`).
- Xác thực bằng cookie phiên `knsv_sid` (HttpOnly). Frontend gọi `fetch(url, { credentials: 'include' })`.
- Lỗi luôn trả `{ "message": "..." }` với mã 400 / 401 / 403 / 404 / 409 / 500.
- Thời gian trả về dạng ISO; `date` = `YYYY-MM-DD`, `time` = `HH:mm` theo giờ Việt Nam.

## Kiểu dữ liệu

```ts
User = { _id, name, faculty, year, avatar, bio, role: 'student'|'admin', status: 'active'|'locked',
         createdAt, rating: { avg: number, count: number },
         email?, phone? }            // email, phone chỉ có khi là chính mình (hoặc admin xem)
Post = { _id, author: User, type: 'ride'|'request', from, to, date, time, departAt, vehicle, helmet,
         cost, note, image, status: 'open'|'hidden'|'full'|'closed'|'removed',
         moderation: 'pending'|'approved'|'rejected', moderationNote, createdAt, pendingRequests? }
JoinRequest = { _id, post: Post(rút gọn), sender: User|id, receiver: User|id, message,
                status: 'pending'|'accepted'|'rejected'|'withdrawn', createdAt }
Trip = { _id, post, from, to, departAt, cost, status: 'confirmed'|'completed'|'cancelled',
         cancelReason, driver: User, passenger: User, role: 'driver'|'passenger', reviewed: boolean }
Message = { _id, conversation, sender: id|null, text, system: boolean, createdAt }
```
`image`, `avatar` là đường dẫn tương đối như `/uploads/posts/abc.webp`.

## Xác thực — `/api/auth`
| Method | Đường dẫn | Body | Trả về |
|---|---|---|---|
| POST | `/register` | `{ name, email, password, faculty?, year? }` | `201 { user }` + cookie |
| POST | `/login` | `{ email, password }` | `{ user }` + cookie (403 nếu bị khóa) |
| POST | `/logout` | – | `{ ok: true }` |
| GET | `/me` | – | `{ user }` hoặc `{ user: null }` |

## Hồ sơ — `/api/users`
| Method | Đường dẫn | Quyền | Body | Trả về |
|---|---|---|---|---|
| GET | `/me` | SV | – | `{ user }` |
| PUT | `/me` | SV | `{ name, phone, faculty, year, bio }` | `{ user }` |
| POST | `/me/avatar` | SV | multipart `avatar` (ảnh) | `{ user }` |
| PUT | `/me/password` | SV | `{ currentPassword, newPassword }` | `{ ok, message }` (đăng xuất mọi phiên) |
| GET | `/:id` | Công khai | – | `{ user, completedTrips, reviews: [{ _id, rating, comment, createdAt, reviewer: { _id, name, avatar } }] }` |

## Tin đăng — `/api/posts`
| Method | Đường dẫn | Quyền | Body / Query | Trả về |
|---|---|---|---|---|
| GET | `/` | Công khai | `?type=ride\|request&from=&to=&date=YYYY-MM-DD` | `{ posts }` (chỉ tin đã duyệt, đang mở, chưa qua giờ) |
| GET | `/mine` | SV | – | `{ posts }` (kèm `pendingRequests`) |
| GET | `/:id` | Công khai* | – | `{ post, isOwner, myRequest, requests }` (`requests` chỉ có khi là chủ tin) |
| POST | `/` | SV | multipart: `type, from, to, date, time, cost, vehicle, helmet, note, image?` | `201 { post }` |
| PUT | `/:id` | Chủ tin | multipart như trên (không đổi `type`), `removeImage=true` để xóa ảnh | `{ post }` |
| PATCH | `/:id/visibility` | Chủ tin | `{ hidden: boolean }` | `{ post }` (bật/tắt hiển thị) |
| DELETE | `/:id` | Chủ tin | – | `{ ok }` (gỡ tin) |

## Đề nghị đi chung — `/api/requests` (SV)
| Method | Đường dẫn | Body | Trả về |
|---|---|---|---|
| GET | `/sent` | – | `{ requests }` (có `receiver`) |
| GET | `/received` | – | `{ requests }` (có `sender`) |
| POST | `/` | `{ postId, message? }` | `201 { request }` |
| POST | `/:id/withdraw` | – | `{ request }` |
| POST | `/:id/reject` | – | `{ request }` |
| POST | `/:id/accept` | – | `{ trip, conversationId }` |

## Lịch đi chung — `/api/trips` (SV)
| Method | Đường dẫn | Body | Trả về |
|---|---|---|---|
| GET | `/` | – | `{ trips }` |
| POST | `/:id/cancel` | `{ reason }` | `{ trip }` |
| POST | `/:id/complete` | – | `{ trip }` |
| POST | `/:id/review` | `{ rating: 1-5, comment? }` | `201 { review }` |

## Tin nhắn — `/api/conversations` (SV)
| Method | Đường dẫn | Body | Trả về |
|---|---|---|---|
| GET | `/` | – | `{ conversations: [{ _id, other: User, lastMessage, lastMessageAt, unread }] }` |
| GET | `/unread-count` | – | `{ count }` |
| POST | `/` | `{ userId }` | `{ conversationId }` |
| GET | `/:id/messages` | – | `{ conversation: { _id, other }, messages }` (đánh dấu đã đọc) |
| POST | `/:id/messages` | `{ text }` | `201 { message }` |

## Báo cáo — `/api/reports` (SV)
| POST | `/` | `{ reason, details?, targetUserId?, postId?, tripId? }` | `201 { report }` |
|---|---|---|---|

`reason` ∈ `spam | fake | harass | no_show | unsafe | other`. Nếu chỉ có `postId` thì người bị báo cáo là chủ tin.

## Quản trị — `/api/admin` (Admin)
| Method | Đường dẫn | Body / Query | Trả về |
|---|---|---|---|
| GET | `/stats` | – | `{ users, locked, pendingPosts, openPosts, trips, completedTrips, cancelledTrips, pendingReports, postsByType: { ride, request }, last7Days: [{ date, posts, trips }] }` |
| GET | `/posts` | `?moderation=pending\|approved\|rejected` | `{ posts }` |
| POST | `/posts/:id/moderate` | `{ decision: 'approved'\|'rejected', note? }` | `{ post }` |
| POST | `/posts/:id/remove` | `{ note? }` | `{ ok }` |
| GET | `/users` | `?q=&status=active\|locked` | `{ users }` (kèm email, phone, lockReason) |
| PATCH | `/users/:id/status` | `{ status: 'active'\|'locked', reason? }` | `{ user }` |
| GET | `/reports` | `?status=pending\|resolved\|dismissed` | `{ reports }` (populate reporter, targetUser, targetPost, handledBy) |
| POST | `/reports/:id/resolve` | `{ action: 'dismiss'\|'warn'\|'lock_user'\|'remove_post', note? }` | `{ report }` |
