# Future Plans & Next Steps

This document outlines the planned features and improvements for Kōsui. These items represent the roadmap for future development and are prioritized based on user value and technical feasibility.

---

## 🎯 High Priority Features

### 1. Personality Quiz Implementation

**Status:** Not Started  
**Priority:** High  
**Estimated Effort:** 2-3 weeks

#### Overview
Implement a comprehensive personality quiz that helps users discover their travel style and preferences. The quiz results will be used to generate personalized itinerary recommendations.

#### Requirements
- **Quiz Structure:**
  - 15-20 questions covering travel preferences
  - Categories: Adventure level, budget comfort, cultural interests, pace preference, group vs solo travel
  - Multiple choice and scale-based questions
  - Estimated completion time: 5 minutes

- **Scoring System:**
  - Personality archetypes (e.g., "The Explorer", "The Relaxer", "The Culture Seeker", "The Adventurer")
  - Weighted scoring algorithm
  - Results stored in user profile

- **Integration Points:**
  - Link from home page footer "Getting Started" section
  - Results displayed on profile page
  - Used for itinerary recommendations in trip planning
  - Stored in database (new `UserPersonality` table or extend `UserPreference`)

#### Technical Implementation
- **Frontend:**
  - New route: `/quiz` or `/personality-quiz`
  - Quiz component with progress tracking
  - Smooth animations and transitions
  - Results visualization page

- **Backend:**
  - New endpoint: `POST /api/user/personality`
  - Scoring algorithm service
  - Database schema update for personality data

- **Database:**
  ```prisma
  model UserPersonality {
    id            String   @id @default(cuid())
    userId        String   @unique
    user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
    archetype     String   // e.g., "explorer", "relaxer", "culture_seeker"
    scores        Json     // Detailed scoring breakdown
    completedAt   DateTime @default(now())
    updatedAt    DateTime @updatedAt
  }
  ```

#### Success Metrics
- 70%+ completion rate for users who start the quiz
- Quiz results influence itinerary recommendations
- User satisfaction with personalized suggestions

---

### 2. Functional Settings Implementation

**Status:** Partially Complete (UI exists, functionality missing)  
**Priority:** High  
**Estimated Effort:** 1-2 weeks

#### Current State
The settings page has toggle switches for various preferences, but they don't actually affect application behavior:
- Profile Visibility (`profileVisibility`)
- Activity Status Visible (`activityStatusVisible`)
- Allow Data Analytics (`allowDataAnalytics`)
- Email Notifications (`emailNotifications`)
- Flight Alerts (`flightAlerts`)
- Trip Reminders (`tripReminders`)
- Group Activity Notifications (`groupActivityNotifications`)
- Marketing Emails (`marketingEmails`)

#### Implementation Tasks

##### 2.1 Profile Visibility Control
- **Backend:**
  - Update profile route to check `profileVisibility` setting
  - Return 403 Forbidden if profile is private and user is not the owner
  - Update `GET /api/user/profile/:userId` endpoint

- **Frontend:**
  - Hide profile from public listings if private
  - Show privacy indicator on profile page
  - Update profile page to respect visibility settings

- **Database:**
  - Ensure `UserPreference.profileVisibility` is properly indexed
  - Add migration if needed

##### 2.2 Activity Status Visibility
- **Backend:**
  - Filter activity feed based on `activityStatusVisible` setting
  - Hide user's online/active status if disabled
  - Update activity endpoints to respect this setting

- **Frontend:**
  - Hide "Last Active" indicators if setting is off
  - Update activity components to check this preference

##### 2.3 Data Analytics Opt-out
- **Backend:**
  - Skip analytics event logging if `allowDataAnalytics` is false
  - Update analytics service to check this preference
  - Ensure no personal data is collected when disabled

- **Frontend:**
  - Disable analytics tracking scripts when setting is off
  - Show confirmation message when toggling off

##### 2.4 Notification Preferences
- **Backend:**
  - Implement email notification service
  - Check notification preferences before sending emails
  - Queue system for different notification types

- **Email Service:**
  - Flight alerts (delays, gate changes, boarding)
  - Trip reminders (upcoming trips, check-in reminders)
  - Group activity notifications (new members, activity updates)
  - Marketing emails (newsletters, promotions)

- **Frontend:**
  - Real-time notification preferences
  - Test notification button for each type

#### Technical Implementation
- **New Service:** `src/services/notification/NotificationService.js`
- **Email Templates:** Create templates for each notification type
- **Queue System:** Consider using Bull or similar for job queuing
- **Testing:** Unit tests for each preference check

#### Success Metrics
- All settings toggles affect application behavior
- Users can successfully control their privacy
- Notification preferences are respected
- Zero unintended notifications sent

---

### 3. Profile Pages Enhancement

**Status:** Basic implementation exists  
**Priority:** High  
**Estimated Effort:** 1-2 weeks

#### Current State
- Basic profile page exists at `/profile` and `/profile/:userId`
- Shows user information, statistics, and achievements
- Limited functionality and personalization

#### Enhancement Tasks

##### 3.1 Profile Completeness
- **Profile Sections:**
  - Bio/About section (editable)
  - Travel preferences summary
  - Favorite destinations
  - Travel statistics (countries visited, trips taken, etc.)
  - Recent trips showcase
  - Social links (optional)

- **Profile Picture:**
  - Already implemented, ensure it works across all views
  - Support for custom uploads and OAuth profile pictures

##### 3.2 Privacy Controls Integration
- Respect `profileVisibility` setting
- Show/hide sections based on privacy preferences
- Public vs. private profile views

##### 3.3 Personality Quiz Results Display
- Show user's travel personality archetype
- Display personality traits and preferences
- Link to retake quiz

##### 3.4 Activity Feed
- Recent trips
- Shared activities
- Achievements and milestones
- Travel photos (future feature)

##### 3.5 Social Features
- Follow/unfollow users (if profile is public)
- View mutual connections
- Share profile link

#### Technical Implementation
- **Database:**
  - Extend `User` model with additional profile fields
  - Create `UserProfile` table for extended information
  - Add `UserFollow` table for social connections

- **API Endpoints:**
  - `GET /api/user/profile/:userId` - Enhanced with more data
  - `PUT /api/user/profile` - Update profile information
  - `POST /api/user/follow/:userId` - Follow user
  - `DELETE /api/user/follow/:userId` - Unfollow user

- **Frontend:**
  - Enhanced profile page layout
  - Edit profile modal/section
  - Privacy-aware rendering

#### Success Metrics
- Profile completion rate increases
- Users engage with profile pages
- Privacy settings work correctly
- Profile views increase

---

### 4. Flight Integration into Trip Dashboard

**Status:** Flights exist separately, need integration  
**Priority:** High  
**Estimated Effort:** 2-3 weeks

#### Current State
- Flight tracking exists on home page (`/home`)
- Trip dashboard exists at `/travel_dashboard`
- Flights and trips are separate entities
- No connection between flights and trips

#### Integration Requirements

##### 4.1 Database Schema Updates
- **Link Flights to Trips:**
  ```prisma
  model Flight {
    // ... existing fields
    tripId      String?
    trip        Trip?    @relation(fields: [tripId], references: [id])
  }
  ```

- **Trip-Flight Relationship:**
  - One trip can have multiple flights
  - Flights can be associated with trip destinations
  - Support for round-trip and multi-city itineraries

##### 4.2 Trip Dashboard Enhancements
- **Flight Section:**
  - Display all flights associated with the trip
  - Show flight status and progress
  - Flight timeline view
  - Quick access to flight details modal

- **Flight Planning:**
  - Add flight to trip from trip dashboard
  - Search and book flights within trip context
  - Flight recommendations based on trip dates/destinations

- **Visual Integration:**
  - Flight cards in trip overview
  - Flight timeline in trip itinerary
  - Airport-to-destination connections

##### 4.3 Flight-Trip Synchronization
- **Automatic Updates:**
  - Flight delays affect trip timeline
  - Gate changes reflected in trip dashboard
  - Arrival times update trip schedule

- **Notifications:**
  - Alert when flight affects trip timing
  - Suggest itinerary adjustments based on flight changes

##### 4.4 Trip Itinerary Integration
- **Timeline View:**
  - Flights appear in chronological order
  - Connection between flight arrival and trip activities
  - Visual flow from airport to hotel/activities

- **Smart Suggestions:**
  - Recommend activities near arrival airport
  - Suggest buffer time between flight and activities
  - Account for time zones in scheduling

#### Technical Implementation
- **Backend:**
  - Update `Flight` model to include `tripId`
  - Migration to link existing flights to trips
  - New endpoints:
    - `POST /api/trip/:tripId/flights` - Add flight to trip
    - `GET /api/trip/:tripId/flights` - Get all flights for trip
    - `DELETE /api/trip/:tripId/flights/:flightId` - Remove flight from trip

- **Frontend:**
  - Update trip dashboard to show flights
  - Flight search modal accessible from trip dashboard
  - Flight timeline component
  - Integration with existing flight tracking

- **Services:**
  - Update `FlightStatusService` to check trip associations
  - Create `TripFlightService` for trip-flight operations

#### Success Metrics
- Users can associate flights with trips
- Flight information appears in trip dashboard
- Flight changes trigger trip updates
- Improved trip planning workflow

---

## 📋 Medium Priority Features

### 5. Enhanced Trip Planning
- Multi-destination trip planning
- Collaborative trip editing
- Trip templates based on personality quiz
- Smart itinerary suggestions

### 6. Advanced Flight Features
- Price tracking and alerts
- Flight comparison tool
- Seat selection integration
- Baggage tracking

### 7. Social Features
- Trip sharing (public/private links)
- Group trip planning
- Traveler matching
- Trip reviews and ratings

### 8. Mobile App
- Native iOS/Android apps
- Offline trip access
- Push notifications
- Mobile-optimized flight tracking

---

## 🔧 Technical Debt & Improvements

### Code Quality
- [ ] Increase test coverage to 80%+
- [ ] Refactor large files (e.g., `home.js` - 3800+ lines)
- [ ] Implement proper error boundaries
- [ ] Add comprehensive logging

### Performance
- [ ] Optimize database queries
- [ ] Implement caching layer
- [ ] Lazy load components
- [ ] Image optimization

### Security
- [ ] Security audit
- [ ] Rate limiting implementation
- [ ] Input validation improvements
- [ ] CSRF protection

### Documentation
- [ ] API documentation (OpenAPI/Swagger)
- [ ] Component documentation
- [ ] Deployment guides
- [ ] Architecture diagrams

---

## 📊 Success Metrics & KPIs

### User Engagement
- Daily Active Users (DAU)
- Monthly Active Users (MAU)
- Feature adoption rates
- User retention rates

### Feature-Specific Metrics
- **Personality Quiz:** Completion rate, retake rate
- **Settings:** Toggle usage, privacy setting adoption
- **Profile Pages:** Profile completion, profile views
- **Flight Integration:** Flights linked to trips, dashboard usage

### Technical Metrics
- API response times
- Error rates
- Uptime percentage
- Database query performance

---

## 🗓️ Timeline Estimate

### Q1 (Next 3 Months)
1. Functional Settings Implementation (Weeks 1-2)
2. Profile Pages Enhancement (Weeks 3-4)
3. Flight Integration into Trip Dashboard (Weeks 5-8)
4. Personality Quiz Implementation (Weeks 9-12)

### Q2 (Months 4-6)
- Advanced trip planning features
- Enhanced flight features
- Social features foundation
- Performance optimizations

---

## 📝 Notes

- All features should follow existing code patterns and SOLID principles
- Maintain backward compatibility during migrations
- Write tests for all new features
- Update documentation as features are implemented
- Consider user feedback in prioritization

---

**Last Updated:** December 2024  
**Maintained By:** Development Team

