const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

/**
 * Helper: verifies caller is a trusted administrator via custom claim
 * or exists in /admins/{uid}.
 */
async function assertAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  if (!request.auth.token.email_verified) {
    throw new HttpsError('permission-denied', 'Verified email required.');
  }
  if (request.auth.token.admin === true) return;
  const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
  if (!adminDoc.exists) {
    throw new HttpsError('permission-denied', 'Administrator privileges required.');
  }
}

/**
 * Callable: Grants or revokes admin custom claims securely server-side.
 * Run bootstrap script once to assign the first super-admin claim.
 */
exports.setAdminRole = onCall(async (request) => {
  await assertAdmin(request);
  const { targetUid, isAdmin } = request.data || {};
  if (typeof targetUid !== 'string' || !/^[a-zA-Z0-9_-]{4,128}$/.test(targetUid)) {
    throw new HttpsError('invalid-argument', 'Invalid targetUid.');
  }
  await admin.auth().setCustomUserClaims(targetUid, { admin: Boolean(isAdmin) });
  if (isAdmin) {
    await db.collection('admins').doc(targetUid).set({
      uid: targetUid,
      label: 'Promoted Admin',
    });
  } else {
    await db.collection('admins').doc(targetUid).delete();
  }
  return { ok: true, targetUid, isAdmin: Boolean(isAdmin) };
});

/**
 * Callable: Atomically transfers an approved player from one room to another,
 * enforcing room capacity limits and preventing stale credential access.
 */
exports.transferPlayerRoom = onCall(async (request) => {
  await assertAdmin(request);
  const { registrationId, sourceRoomId, targetRoomId } = request.data || {};
  if (!registrationId || !targetRoomId) {
    throw new HttpsError('invalid-argument', 'registrationId and targetRoomId are required.');
  }

  return db.runTransaction(async (tx) => {
    const regRef = db.collection('registrations').doc(registrationId);
    const regSnap = await tx.get(regRef);
    if (!regSnap.exists) {
      throw new HttpsError('not-found', 'Registration not found.');
    }
    const reg = regSnap.data();
    if (reg.status !== 'approved') {
      throw new HttpsError('failed-precondition', 'Only approved players can be transferred.');
    }

    const targetRoomRef = db.collection('rooms').doc(targetRoomId);
    const targetRoomSnap = await tx.get(targetRoomRef);
    if (!targetRoomSnap.exists) {
      throw new HttpsError('not-found', 'Target room not found.');
    }
    const targetRoom = targetRoomSnap.data();
    if (targetRoom.tournamentId !== reg.tournamentId) {
      throw new HttpsError('failed-precondition', 'Rooms must belong to the same tournament.');
    }
    if (targetRoom.assignedCount >= targetRoom.capacity) {
      throw new HttpsError('resource-exhausted', 'Target room is at full capacity.');
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    if (sourceRoomId && sourceRoomId !== targetRoomId) {
      const sourceRoomRef = db.collection('rooms').doc(sourceRoomId);
      const sourceRoomSnap = await tx.get(sourceRoomRef);
      if (sourceRoomSnap.exists) {
        const nextSource = Math.max(0, (sourceRoomSnap.data().assignedCount || 0) - 1);
        tx.update(sourceRoomRef, { assignedCount: nextSource, updatedAt: now });
      }
      const oldAssignmentRef = db.collection('roomPlayers').doc(`${sourceRoomId}_${reg.userId}`);
      tx.delete(oldAssignmentRef);
    }

    const newAssignmentId = `${targetRoomId}_${reg.userId}`;
    const newAssignmentRef = db.collection('roomPlayers').doc(newAssignmentId);
    const nextSlot = (targetRoom.assignedCount || 0) + 1;

    tx.set(newAssignmentRef, {
      id: newAssignmentId,
      roomId: targetRoomId,
      tournamentId: reg.tournamentId,
      userId: reg.userId,
      registrationId,
      playerName: reg.playerName,
      inGameName: reg.inGameName,
      freeFireUid: reg.freeFireUid,
      teamName: reg.teamName || '',
      slotNumber: nextSlot,
      status: 'assigned',
      assignedAt: now,
      updatedAt: now,
    });

    tx.update(targetRoomRef, {
      assignedCount: nextSlot,
      updatedAt: now,
    });

    tx.update(regRef, {
      assignedRoomId: targetRoomId,
      assignedRoomName: targetRoom.roomName,
      updatedAt: now,
    });

    return { ok: true, targetRoomId, slotNumber: nextSlot };
  });
});

/**
 * Callable: Server-side gated room credential fetch (optional alternative to
 * direct Firestore security-rule guarded read from roomCredentials/{roomId}).
 */
exports.getAssignedRoomCredentials = onCall(async (request) => {
  if (!request.auth || !request.auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'Verified login required.');
  }
  const { roomId } = request.data || {};
  if (typeof roomId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(roomId)) {
    throw new HttpsError('invalid-argument', 'Valid roomId is required.');
  }

  const uid = request.auth.uid;
  const roomSnap = await db.collection('rooms').doc(roomId).get();
  if (!roomSnap.exists || !roomSnap.data().isPublished) {
    throw new HttpsError('permission-denied', 'Room credentials are not published yet.');
  }

  const assignmentSnap = await db.collection('roomPlayers').doc(`${roomId}_${uid}`).get();
  if (!assignmentSnap.exists || assignmentSnap.data().status !== 'assigned') {
    throw new HttpsError('permission-denied', 'You are not assigned to this room.');
  }

  const regSnap = await db.collection('registrations').doc(assignmentSnap.data().registrationId).get();
  if (!regSnap.exists || regSnap.data().status !== 'approved' || regSnap.data().assignedRoomId !== roomId) {
    throw new HttpsError('permission-denied', 'Registration is not approved for this room.');
  }

  const credSnap = await db.collection('roomCredentials').doc(roomId).get();
  if (!credSnap.exists) {
    throw new HttpsError('not-found', 'Room credentials not configured yet.');
  }

  return credSnap.data();
});
