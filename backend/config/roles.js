export const USER_ROLES = Object.freeze({
  ADMINISTRATOR: 'Administrator',
  DONOR: 'Donor',
  VOLUNTEER: 'Volunteer',
  RECEIVER: 'Receiver',
});

export const PUBLIC_SIGNUP_ROLES = Object.freeze([
  USER_ROLES.DONOR,
  USER_ROLES.VOLUNTEER,
  USER_ROLES.RECEIVER,
]);

export const ALL_USER_ROLES = Object.freeze(Object.values(USER_ROLES));
