from flask import Flask, render_template, jsonify, request
import pymysql
pymysql.install_as_MySQLdb()

from flask_mysqldb import MySQL
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# ── MySQL (XAMPP defaults) ──────────────────────────────────────────────────
app.config["MYSQL_HOST"] = "localhost"
app.config["MYSQL_USER"] = "root"
app.config["MYSQL_PASSWORD"] = ""
app.config["MYSQL_DB"] = "smartmis"

mysql = MySQL(app)

# ── Helpers ─────────────────────────────────────────────────────────────────
def query(sql, args=(), commit=False):
    cur = mysql.connection.cursor()
    cur.execute(sql, args)
    if commit:
        mysql.connection.commit()
        cur.close()
        return None
    rows = cur.fetchall()
    cols = [d[0] for d in cur.description]
    cur.close()
    return [dict(zip(cols, row)) for row in rows]


# ════════════════════════════════════════════════════════════════════════════
#  EMPLOYEES
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/employees")
def get_employees():
    rows = query("SELECT * FROM employees ORDER BY id DESC")
    return jsonify(rows)


@app.route("/api/employees/add", methods=["POST"])
def add_employee():
    d = request.json
    query(
        "INSERT INTO employees (name, role, dept, status) VALUES (%s,%s,%s,%s)",
        (d["name"], d["role"], d["dept"], d["status"]),
        commit=True,
    )
    return jsonify({"message": "Employee added"})


@app.route("/api/employees/update/<int:id>", methods=["PUT"])
def update_employee(id):
    d = request.json
    query(
        "UPDATE employees SET name=%s, role=%s, dept=%s, status=%s WHERE id=%s",
        (d["name"], d["role"], d["dept"], d["status"], id),
        commit=True,
    )
    return jsonify({"message": "Employee updated"})


@app.route("/api/employees/delete/<int:id>", methods=["DELETE"])
def delete_employee(id):
    query("DELETE FROM employees WHERE id=%s", (id,), commit=True)
    return jsonify({"message": "Employee deleted"})


# ════════════════════════════════════════════════════════════════════════════
#  PRODUCTS / INVENTORY
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/products")
def get_products():
    rows = query("SELECT * FROM products ORDER BY id DESC")
    return jsonify(rows)


@app.route("/api/products/add", methods=["POST"])
def add_product():
    d = request.json
    query(
        "INSERT INTO products (name, price, stock) VALUES (%s,%s,%s)",
        (d["name"], d["price"], d["stock"]),
        commit=True,
    )
    return jsonify({"message": "Product added"})


@app.route("/api/products/delete/<int:id>", methods=["DELETE"])
def delete_product(id):
    query("DELETE FROM products WHERE id=%s", (id,), commit=True)
    return jsonify({"message": "Product deleted"})


# ════════════════════════════════════════════════════════════════════════════
#  ORDERS
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/orders")
def get_orders():
    rows = query("""
        SELECT o.id, o.customer, o.total, o.status, o.created_at
        FROM orders o
        ORDER BY o.id DESC
    """)
    return jsonify(rows)


@app.route("/api/orders/add", methods=["POST"])
def add_order():
    d = request.json
    query(
        "INSERT INTO orders (customer, total, status) VALUES (%s,%s,%s)",
        (d["customer"], d["total"], d["status"]),
        commit=True,
    )
    return jsonify({"message": "Order created"})


@app.route("/api/orders/status/<int:id>", methods=["PUT"])
def update_order_status(id):
    d = request.json
    query(
        "UPDATE orders SET status=%s WHERE id=%s",
        (d["status"], id),
        commit=True,
    )
    return jsonify({"message": "Order status updated"})


# ════════════════════════════════════════════════════════════════════════════
#  DASHBOARD STATS
# ════════════════════════════════════════════════════════════════════════════

@app.route("/api/stats")
def get_stats():
    emp_count   = query("SELECT COUNT(*) AS c FROM employees")[0]["c"]
    order_count = query("SELECT COUNT(*) AS c FROM orders")[0]["c"]
    revenue     = query("SELECT COALESCE(SUM(total),0) AS r FROM orders WHERE status != 'Cancelled'")[0]["r"]
    low_stock   = query("SELECT COUNT(*) AS c FROM products WHERE stock < 10")[0]["c"]
    return jsonify({
        "employees": emp_count,
        "orders": order_count,
        "revenue": float(revenue),
        "low_stock": low_stock,
    })


# ── Dev server ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True)
