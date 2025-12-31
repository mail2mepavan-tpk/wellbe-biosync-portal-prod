-- Update system notifications for v3.9.10

-- Clear old notifications
DELETE FROM system_notifications WHERE created_at < NOW() - INTERVAL '30 days';

-- Add version update notification
INSERT INTO system_notifications (
    id,
    type,
    title,
    message,
    priority,
    created_at,
    expires_at,
    is_active
) VALUES (
    gen_random_uuid(),
    'version_update',
    'System Updated to v3.9.10',
    'Major updates: Total Transformation PDF reading capability and inventory custom items auto-save feature. TT AI now analyzes actual lab values from uploaded PDFs. Inventory items save automatically with visual feedback.',
    'medium',
    NOW(),
    NOW() + INTERVAL '7 days',
    true
);

-- Add feature notification for TT
INSERT INTO system_notifications (
    id,
    type,
    title,
    message,
    priority,
    created_at,
    expires_at,
    is_active
) VALUES (
    gen_random_uuid(),
    'new_feature',
    'TT AI Now Reads PDF Content',
    'Total Transformation AI reports can now analyze actual blood work PDFs. Upload patient lab results and the AI will provide specific value analysis instead of generic recommendations.',
    'high',
    NOW(),
    NOW() + INTERVAL '14 days',
    true
);

-- Add feature notification for inventory
INSERT INTO system_notifications (
    id,
    type,
    title,
    message,
    priority,
    created_at,
    expires_at,
    is_active
) VALUES (
    gen_random_uuid(),
    'new_feature',
    'Inventory Custom Items Auto-Save',
    'Custom inventory items now save automatically when entered. Look for yellow background while typing and green when saved. Export/import your custom items for backup.',
    'medium',
    NOW(),
    NOW() + INTERVAL '14 days',
    true
);
EOF < /dev/null
