#!/bin/bash
BASE="http://localhost:8000/api/v1"
TS=$(date +%s)

echo "=== 1. Inscription client ==="
R1=$(curl -s -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d "{\"pseudo\":\"client$TS\",\"email\":\"client$TS@test.com\",\"phone\":\"+22177000$TS\",\"password\":\"Password123!\",\"role\":\"client\"}")
echo "$R1"
TOKEN1=$(echo "$R1" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo "TOKEN1=$TOKEN1"

echo "=== 2. Inscription intervenant (courier) ==="
R2=$(curl -s -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d "{\"pseudo\":\"prov$TS\",\"email\":\"prov$TS@test.com\",\"phone\":\"+22178000$TS\",\"password\":\"Password123!\",\"role\":\"provider\",\"kind\":\"courier\"}")
echo "$R2"
TOKEN2=$(echo "$R2" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
OTP=000000
echo "TOKEN2=$TOKEN2"
PROV_ID=$(echo "$R2" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
docker compose exec -T postgres psql -U relais -d relais -c "UPDATE provider_profiles SET validation_status='validated', validated_at=now() WHERE user_id=$PROV_ID;" 2>/dev/null || docker compose exec -T postgres psql -U relais -d relais -c "UPDATE providers SET validation_status='validated', validated_at=now() WHERE user_id=$PROV_ID;"
echo "PROV_ID=$PROV_ID (approuve en dev)"
OTP=000000
echo "OTP=$OTP"
echo "OTP=$OTP"

echo "=== 3. Vérification OTP intervenant ==="
curl -s -X POST $BASE/auth/otp/verify -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d "{\"phone\":\"+22178000$TS\",\"code\":\"${OTP:-123456}\"}" | head -c 300
echo ""

echo "=== 4. Création demande course (client) ==="
REQ=$(curl -s -X POST $BASE/requests -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d '{"type":"course","title":"Livraison colis Dakar","description":"Livrer un colis","location_text":"Dakar","budget_cap_xof":5000,"deadline_at":"2026-12-10T18:00:00Z","items":[{"label":"Colis","quantity":1}]}')
echo "$REQ"
REQ_ID=$(echo "$REQ" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "REQUEST_ID=$REQ_ID"

echo "=== 5. Offre intervenant ==="
OFFER=$(curl -s -X POST $BASE/requests/$REQ_ID/offers -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"price_xof":4000,"delay_hours":24,"message":"Je peux livrer"}')
echo "$OFFER"
OFFER_ID=$(echo "$OFFER" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "OFFER_ID=$OFFER_ID"

echo "=== 6. Acceptation offre (client) ==="
MISSION=$(curl -s -X POST $BASE/offers/$OFFER_ID/accept -H "Authorization: Bearer $TOKEN1")
echo "$MISSION"
MISSION_ID=$(echo "$MISSION" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "MISSION_ID=$MISSION_ID"

echo "=== 10. Initiation paiement (client) ==="
PAY=$(curl -s -X POST $BASE/payments -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d "{\"mission_id\":$MISSION_ID,\"idempotency_key\":\"test-$TS\"}")
echo "$PAY"
PAY_ID=$(echo "$PAY" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "PAYMENT_ID=$PAY_ID"

echo "=== 11. Simulateur PSP (dev) ==="
curl -s -X POST $BASE/simulator/$PAY_ID/success -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== 7. Étape intervenant ==="
curl -s -X POST $BASE/missions/$MISSION_ID/steps -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"state":"in_progress","note":"En route"}' | head -c 300
echo ""

echo "=== 8. Message client ==="
curl -s -X POST $BASE/missions/$MISSION_ID/messages -H "Authorization: Bearer $TOKEN1" -H "Content-Type: application/json" \
  -d '{"body":"Où en es-tu ?"}' | head -c 300
echo ""

echo "=== 9. Message intervenant ==="
curl -s -X POST $BASE/missions/$MISSION_ID/messages -H "Authorization: Bearer $TOKEN2" -H "Content-Type: application/json" \
  -d '{"body":"Je suis en route"}' | head -c 300
echo ""

echo "=== 12. Détail paiement ==="
curl -s $BASE/payments/$PAY_ID -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== 13. Détail mission ==="
curl -s $BASE/missions/$MISSION_ID -H "Authorization: Bearer $TOKEN1" | head -c 300
echo ""

echo "=== FIN ==="
