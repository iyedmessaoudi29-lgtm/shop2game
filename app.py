from flask import Flask, render_template, request, jsonify
import os
import re
import sqlite3
import uuid

app = Flask(__name__)
DATABASE = os.path.join(os.path.dirname(__file__), 'shop2game.db')

GEM_PACKS = [
    {"id": "pack1", "gems": 50, "price": 0.99},
    {"id": "pack2", "gems": 120, "price": 1.99},
    {"id": "pack3", "gems": 250, "price": 3.99},
    {"id": "pack4", "gems": 600, "price": 8.99},
]

TOURNAMENT_PLAYERS = []


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db_connection()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS purchases (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id TEXT UNIQUE,
            user_id TEXT,
            pack_id TEXT,
            gems INTEGER,
            price REAL,
            discount REAL,
            promo_code TEXT,
            status TEXT,
            free_offer INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.execute('''
        CREATE TABLE IF NOT EXISTS tournament_players (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT UNIQUE,
            registration_id TEXT,
            status TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()


@app.route('/')
def index():
    return render_template('index.html', packs=GEM_PACKS)


@app.route('/purchase', methods=['POST'])
def purchase():
    data = request.get_json() or {}
    user_id = (data.get('user_id') or '').strip()
    pack_id = data.get('pack_id')
    promo_code = (data.get('promo_code') or '').strip().upper()

    # Basic validation: numeric user id exactly 10 digits
    if not re.match(r'^\d{10}$', user_id):
        return jsonify({'success': False, 'error': 'Invalid user id format (must be 10 digits)'}), 400

    pack = next((p for p in GEM_PACKS if p['id'] == pack_id), None)
    if not pack:
        return jsonify({'success': False, 'error': 'Invalid pack selected'}), 400

    # Promo code logic: first pack free if code is NIGHTFURY and user chose pack1
    discount = 0.0
    free_offer = False
    if promo_code == 'NIGHTFURY' and pack_id == 'pack1':
        discount = pack['price']
        free_offer = True

    # Mock processing (no real payment integration)
    order = {
        'order_id': f'ORD-{uuid.uuid4().hex[:12].upper()}',
        'user_id': user_id,
        'gems': pack['gems'],
        'price': pack['price'] - discount,
        'discount': discount,
        'promo_code': promo_code,
        'status': 'delivered',
        'free_offer': free_offer
    }

    conn = get_db_connection()
    conn.execute(
        'INSERT INTO purchases (order_id, user_id, pack_id, gems, price, discount, promo_code, status, free_offer) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        (order['order_id'], order['user_id'], pack_id, order['gems'], order['price'], order['discount'], order['promo_code'], order['status'], int(order['free_offer']))
    )
    conn.commit()
    conn.close()

    return jsonify({'success': True, 'order': order})


@app.route('/tournament', methods=['POST'])
def tournament_register():
    data = request.get_json() or {}
    user_id = (data.get('user_id') or '').strip()

    # Validate: numeric user id exactly 10 digits
    if not re.match(r'^\d{10}$', user_id):
        return jsonify({'success': False, 'error': 'Invalid user id format (must be 10 digits)'}), 400

    # Check if player already registered via database
    conn = get_db_connection()
    existing = conn.execute(
        'SELECT 1 FROM tournament_players WHERE user_id = ?',
        (user_id,)
    ).fetchone()
    if existing:
        conn.close()
        return jsonify({'success': False, 'error': 'Already registered in tournament'}), 400

    # Register player
    player = {
        'user_id': user_id,
        'registration_id': f'TOURNAMENT-{user_id[-6:]}',
        'status': 'registered'
    }

    conn.execute(
        'INSERT INTO tournament_players (user_id, registration_id, status) VALUES (?, ?, ?)',
        (player['user_id'], player['registration_id'], player['status'])
    )
    conn.commit()
    conn.close()

    # Print to terminal
    print(f'✓  PLAYER : ID = {user_id} | Registration ID = {player["registration_id"]}')

    return jsonify({'success': True, 'player': player, 'message': 'تم التسجيل بنجاح!'})


if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
 