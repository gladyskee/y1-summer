# Campus Events Management System

A full-stack web application that allows students to discover, register, and manage campus events, with support for RSVP, waitlists, bookmarks, and organizer dashboards.

---

## Features

### User Features
- Browse upcoming events
- Search events by title and date
- RSVP for events
- Join waitlists when events are full
- Cancel RSVP or leave waitlist
- Bookmark events ("My Interests")
- Receive notifications (e.g. waitlist promotion)
- View personal registered events

---

### Organizer Features
- Create new events
- Edit event details
- Delete events
- View all events created
- Track:
  - Total attendees
  - Waitlist counts
  - Event capacity status
- Access organizer dashboard

---

### Smart System Features
- Automatic waitlist → attendee promotion
- Notification system for:
  - RSVP confirmation
  - Waitlist promotion
- Expired bookmarks auto-cleanup
- Prevent duplicate RSVP / waitlist entries
- RSVP deadline enforcement

---

## Tech Stack
- **Frontend:** HTML, CSS, EJS  
- **Backend:** Node.js, Express  
- **Database:** MongoDB (Mongoose)  
- **Authentication:** Express Session + bcrypt  
- **Environment Config:** dotenv  

---

## Project Structure
/models
/controllers
/routes
/middleware
/views


MVC architecture is used for clean separation of concerns.

---

## ⚙️ Setup Instructions

```bash
git clone <your-repo-link>
cd wad1-project
npm install

- create a config.env file:
PORT=3000
MONGO_URI=your_mongodb_connection
SESSION_SECRET=your_secret

- run the app:
npm run dev



# y1-summer
Built as part of a full-stack project to explore real-world event management logic including waitlists, notifications, and user interaction flows.
