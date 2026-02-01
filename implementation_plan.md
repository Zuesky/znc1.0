Update Archive Chart Data Logic
1.  **Objective**: Change the Admin Archive Chart to display real-time data from all department archives.
2.  **File Modified**: `app.py`
3.  **Endpoint**: `/api/admin/accounts`
4.  **Logic Logic**:
    -   Fetch all department usernames.
    -   Iterate through each department.
    -   Count documents where `archive_status` is `true` AND the department is either the sender or receiver.
    -   Return this calculated data as `chartData` to be rendered in `adminhome.html`.
5.  **Result**: The admin dashboard now reflects the actual number of archived documents per department.
