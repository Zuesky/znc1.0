import json
import os
import uuid
import datetime
from flask import Flask, request, jsonify, send_from_directory

# --- INITIALIZATION ---
app = Flask(__name__, static_url_path='', static_folder='.')

# Single JSON file for all temporary data 
DB_FILE = "temp_db.json"

# --- UTILITY FUNCTIONS ---
def load_db():
    if os.path.exists(DB_FILE):
        with open(DB_FILE, "r") as f:
            return json.load(f)
    else:
        return {"admins": [], "departments": [], "documents": [], "chart_data": {"labels": ["OGM","Finance","Technical","HR","IT"], "data":[12,19,3,5,2]}, "login_logs": []} 

def save_db(db_data):
    with open(DB_FILE, "w") as f:
        json.dump(db_data, f, indent=4, default=str)

# Load database
db = load_db()
if "login_logs" not in db: db["login_logs"] = []
if "sound_settings" not in db:
    db["sound_settings"] = {
        "adminAction": {"type": "default", "file": ""},
        "loginSuccess": {"type": "default", "file": ""},
        "forgotPass": {"type": "default", "file": ""},
        "typingSound": {"type": "default", "file": ""}
    }
save_db(db)

# --- INITIAL DATA SEEDING ---
def seed_initial_data():
    # Ensure admin user exists and has correct password
    admin_user = next((a for a in db["admins"] if a["username"] == "admin"), None)
    if admin_user:
        admin_user["password"] = "admin"
    else:
        db["admins"].append({"id": str(uuid.uuid4()), "username": "admin", "password": "admin", "role": "admin"})

    if not db["departments"]:
        default_depts = [
            {"username": "OGM", "password": "ogm", "role": "department"},
            {"username": "CPD", "password": "cpd", "role": "department"},
            {"username": "DAS", "password": "das", "role": "department"},
            {"username": "BAC", "password": "bac", "role": "department"},
            {"username": "FSD", "password": "fsd", "role": "department"},
            {"username": "HR", "password": "hr", "role": "department"},
            {"username": "ISD", "password": "isd", "role": "department"},
            {"username": "AUD", "password": "aud", "role": "department"},
            {"username": "TSD", "password": "tsd", "role": "department"}
        ]
        for d in default_depts:
            d["id"] = str(uuid.uuid4())
            db["departments"].append(d)
    save_db(db)

seed_initial_data()

# =====================================
# AUTHENTICATION
# =====================================
@app.route('/api/login/<user_type>', methods=['POST'])
def login(user_type):
    data = request.json
    username = data.get('username')
    password = data.get('password')

    collection = db["departments"] if user_type=='department' else db["admins"]
    account = next((a for a in collection if a["username"]==username), None)

    if account:
        if account["password"] == password:
            # LOG LOGIN
            session_id = str(uuid.uuid4())
            db["login_logs"].append({
                "session_id": session_id,
                "username": username,
                "role": user_type,
                "login_time": datetime.datetime.now().isoformat(),
                "logout_time": None
            })
            save_db(db)
            return jsonify({
                "success": True, 
                "message": "Login successful", 
                "username": username, 
                "department": username,
                "session_id": session_id
            })
        return jsonify({"success": False, "message": "Invalid password"}), 401
    return jsonify({"success": False, "message": "User not found"}), 404

@app.route('/api/logout', methods=['POST'])
def logout():
    data = request.json
    session_id = data.get('session_id')
    
    if session_id:
        # Find the log entry with this session_id
        for log in db["login_logs"]:
            if log.get("session_id") == session_id:
                log["logout_time"] = datetime.datetime.now().isoformat()
                save_db(db)
                return jsonify({"success": True})
    
    return jsonify({"success": False, "message": "Session not found"}), 400

@app.route('/api/admin/logs', methods=['GET', 'DELETE'])
def login_logs_handler():
    if request.method == 'DELETE':
        db["login_logs"] = []
        save_db(db)
        return jsonify({"success": True, "message": "All logs cleared successfully"})
    
    return jsonify({"logs": sorted(db["login_logs"], key=lambda x: x.get('login_time', x.get('timestamp', '')), reverse=True)})

# =====================================
# ADMIN MANAGEMENT
# =====================================
@app.route('/api/admin/accounts', methods=['GET'])
def get_all_accounts():
    # Calculate dynamic chart data
    dept_names = [d["username"] for d in db["departments"]]
    chart_counts = []
    
    for dept in dept_names:
        count = sum(1 for d in db["documents"] 
                    if d.get("archive_status") and 
                    (d.get("sent_by") == dept or d.get("received_by") == dept))
        chart_counts.append(count)

    dynamic_chart_data = {
        "labels": dept_names,
        "data": chart_counts
    }

    return jsonify({
        "departments": db["departments"], 
        "admins": db["admins"], 
        "chartData": dynamic_chart_data
    })

@app.route('/api/admin/account', methods=['POST', 'PUT', 'DELETE'])
def manage_account():
    data = request.json
    account_type = data.get('type')
    collection = db["departments"] if account_type=='department' else db["admins"]

    if request.method=='POST':
        username = data.get('username')
        password = data.get('password')
        if not username or not password:
            return jsonify({"message":"Missing username or password"}),400
        if any(a["username"]==username for a in collection):
            return jsonify({"message":f"Account '{username}' exists."}),409
        new_account = {"id": str(uuid.uuid4()), "username": username, "password": password, "role": account_type}
        collection.append(new_account)
        save_db(db)
        return jsonify({"message":f"Created {account_type} account.","id":new_account["id"]}),201

    elif request.method=='PUT':
        doc_id = data.get('id')
        password = data.get('password')
        account = next((a for a in collection if a["id"]==doc_id), None)
        if not account: return jsonify({"message":"Account not found"}),404
        account["password"]=password
        save_db(db)
        return jsonify({"message":f"Updated {account_type} account."})

    elif request.method=='DELETE':
        doc_id = data.get('id')
        account = next((a for a in collection if a["id"]==doc_id), None)
        if not account: return jsonify({"message":"Account not found"}),404
        collection.remove(account)
        save_db(db)
        return jsonify({"message":f"Deleted {account_type} account."})

@app.route('/api/admin/chartdata', methods=['PUT'])
def update_chart_data():
    new_data = request.json.get('data')
    if not isinstance(new_data,list): return jsonify({"message":"Invalid data format"}),400
    db["chart_data"]["data"] = new_data
    save_db(db)
    return jsonify({"message":"Chart data updated"})

# =====================================
# DEPARTMENT WORKFLOW
# =====================================
# Ensure upload directory exists
UPLOAD_FOLDER = 'uploaded_files'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

@app.route('/api/dept/send', methods=['POST'])
def send_document():
    # Handle Multipart/Form-Data
    if request.files or request.form:
        files = request.files.getlist('files') # Get list of files
        sender_dept = request.form.get('sender_dept')
        
        # Determine receivers: could be list (JSON) or single
        receiver_depts_json = request.form.get('receiver_depts')
        receiver_dept_single = request.form.get('receiver_dept')
        
        receivers = []
        if receiver_depts_json:
            try:
                receivers = json.loads(receiver_depts_json)
            except:
                pass
        
        if not receivers and receiver_dept_single:
            receivers = [receiver_dept_single]
            
        consider = request.form.get('consider')
        doc_name = request.form.get('doc_name')
        
        saved_filenames = []
        if files:
            for file in files:
                if file and file.filename != '':
                    filename = file.filename
                    # Ensure filename is unique or handle overwrites? For now just save.
                    # Good practice to secure filename but sticking to user request.
                    file.save(os.path.join(UPLOAD_FOLDER, filename))
                    saved_filenames.append(filename)
            
        stored_content = "No File"
        if saved_filenames:
            # Join with special delimiter '|||' to avoid comma issues in filenames
            stored_content = "|||".join(saved_filenames)

        data = {
            "sender_dept": sender_dept,
            "receivers": receivers,
            "consider": consider,
            "doc_name": doc_name,
            "file_content": stored_content 
        }
    else:
        # Fallback for JSON
        data = request.json
        receivers = data.get("receivers", [data.get("receiver_dept")] if data.get("receiver_dept") else [])

    if not data.get("sender_dept") or not receivers or not data.get("doc_name"):
         return jsonify({"success": False, "message": "Missing fields"}), 400

    # Generate ONE tracking code for this batch
    tracking_code = str(uuid.uuid4()).split('-')[0].upper()
    
    docs_created = []
    
    for receiver in receivers:
        doc = {
            "id": str(uuid.uuid4()),
            "tracking_code": tracking_code, # Shared Code
            "sent_by": data.get("sender_dept"),
            "received_by": receiver,
            "consider": data.get("consider"),
            "doc_name": data.get("doc_name"),
            "file_content": data.get("file_content", "No File"),
            "date_sent": datetime.datetime.now().isoformat(),
            "status": "Sent",
            "history":[{"department":data.get("sender_dept"),"action":"Sent","timestamp":datetime.datetime.now().isoformat()}],
            "archive_status": False
        }
        db["documents"].append(doc)
        docs_created.append(doc["id"])
        
    save_db(db)
    return jsonify({"success": True, "tracking_code": tracking_code, "ids": docs_created}), 201

@app.route('/uploaded_files/<path:filename>')
def serve_uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

@app.route('/api/dept/receive', methods=['GET','POST'])
def manage_received_documents():
    if request.method=='GET':
        dept = request.args.get('dept')
        # Return documents received by this dept that are NOT archived
        docs = [d for d in db["documents"] if d["received_by"]==dept and not d["archive_status"]]
        return jsonify({"items": docs})
    elif request.method=='POST':
        doc_id = request.json.get("document_id")
        dept_name = request.json.get("dept_name")
        status = request.json.get("status", "Received") # Use provided status or default to Received
        
        doc = next((d for d in db["documents"] if d["id"]==doc_id), None)
        if not doc: return jsonify({"message":"Document not found"}),404
        
        doc["status"] = status
        doc["history"].append({"department":dept_name,"action":status,"timestamp":datetime.datetime.now().isoformat()})
        save_db(db)
        return jsonify({"success":True})

@app.route('/api/dept/track', methods=['GET'])
def track_documents():
    dept = request.args.get('dept')
    # Return documents sent by this dept that are NOT archived (active tracking)
    docs = [d for d in db["documents"] if d["sent_by"]==dept and not d["archive_status"]]
    return jsonify({"items": docs})

@app.route('/api/dept/archive', methods=['GET', 'POST'])
def archive_document():
    if request.method == 'POST':
        doc_id = request.json.get("document_id")
        doc = next((d for d in db["documents"] if d["id"]==doc_id), None)
        if not doc: return jsonify({"message":"Document not found"}),404
        doc["archive_status"]=True
        doc["date_archived"]=datetime.datetime.now().isoformat()
        save_db(db)
        return jsonify({"success":True})
    elif request.method == 'GET':
        dept = request.args.get('dept')
        # Return archived documents where this dept is sender or receiver
        docs = [d for d in db["documents"] if d["archive_status"] and (d["sent_by"]==dept or d["received_by"]==dept)]
        return jsonify({"items": docs})

# =====================================
# SOUND SETTINGS API
# =====================================
SOUNDS_FOLDER = 'static/sounds'
if not os.path.exists(SOUNDS_FOLDER):
    os.makedirs(SOUNDS_FOLDER)

@app.route('/api/sounds/config', methods=['GET', 'POST'])
def sound_config():
    if request.method == 'GET':
        return jsonify(db.get("sound_settings", {}))
    elif request.method == 'POST':
        new_settings = request.json
        if not new_settings:
            return jsonify({"message": "No data provided"}), 400
        
        current = db.get("sound_settings", {})
        # Merge updates
        for key, val in new_settings.items():
            if key in current:
                # Update type and potentially file if cleared/changed
                if "type" in val: current[key]["type"] = val["type"]
                if "file" in val: current[key]["file"] = val["file"]
            else:
                current[key] = val
                
        db["sound_settings"] = current
        save_db(db)
        return jsonify({"success": True, "settings": current})

@app.route('/api/admin/backup', methods=['GET'])
def backup_data():
    backup_type = request.args.get('type')
    
    if not backup_type:
        return jsonify({"message": "Backup type required"}), 400

    data_to_backup = {}
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"backup_{backup_type}_{timestamp}.json"

    if backup_type == 'all':
        data_to_backup = db
    elif backup_type == 'admin':
        data_to_backup = {
            "admins": db.get("admins", []),
            "login_logs": db.get("login_logs", []),
            "chart_data": db.get("chart_data", {}),
            "sound_settings": db.get("sound_settings", {})
        }
    elif backup_type == 'dept':
        data_to_backup = {
            "departments": db.get("departments", []),
            "documents": db.get("documents", [])
        }
    else:
        return jsonify({"message": "Invalid backup type"}), 400

    # Create a temporary response
    from flask import Response
    json_str = json.dumps(data_to_backup, indent=4, default=str)
    
    return Response(
        json_str,
        mimetype="application/json",
        headers={"Content-disposition": f"attachment; filename={filename}"}
    )

@app.route('/api/admin/restore', methods=['POST'])
def restore_data():
    if 'file' not in request.files:
        return jsonify({"message": "No file uploaded"}), 400
    
    file = request.files['file']
    restore_type = request.form.get('type')
    
    if not file or not restore_type:
        return jsonify({"message": "Invalid request"}), 400

    try:
        data = json.load(file)
        # simplistic replace logic
        global db
        
        if restore_type == 'all':
            db = data 
            save_db(db)
        elif restore_type == 'admin':
            if "admins" in data: db["admins"] = data["admins"]
            if "login_logs" in data: db["login_logs"] = data["login_logs"]
            if "chart_data" in data: db["chart_data"] = data["chart_data"]
            if "sound_settings" in data: db["sound_settings"] = data["sound_settings"]
            save_db(db)
        elif restore_type == 'dept':
            if "departments" in data: db["departments"] = data["departments"]
            if "documents" in data: db["documents"] = data["documents"]
            save_db(db)
        
        return jsonify({"success": True, "message": f"{restore_type.capitalize()} restore successful"})
    except Exception as e:
        return jsonify({"success": False, "message": f"Restore failed: {str(e)}"}), 500

@app.route('/api/sounds/upload', methods=['POST'])
def upload_sound():
    if 'file' not in request.files:
        return jsonify({"success": False, "message": "No file part"}), 400
    
    file = request.files['file']
    key = request.form.get('key')
    
    if file.filename == '' or not key:
        return jsonify({"success": False, "message": "No file or key selected"}), 400

    if file:
        # Save file with a unique name or overwrite key-based name
        # Using key + extension to keep it simple, or unique ID
        ext = os.path.splitext(file.filename)[1]
        filename = f"{key}_{uuid.uuid4().hex[:8]}{ext}"
        filepath = os.path.join(SOUNDS_FOLDER, filename)
        file.save(filepath)
        
        # Return the web-accessible path
        # Assuming static folder is root, so static/sounds/...
        web_path = f"static/sounds/{filename}"
        
        return jsonify({"success": True, "filepath": web_path})

# =====================================
# STATIC FILES
# =====================================
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

# --- RUN APP ---
if __name__=='__main__':
    app.run(debug=True, host='0.0.0.0', port=int(os.environ.get('PORT',8080)))
